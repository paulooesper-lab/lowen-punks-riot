// Golpes de desenho animado: wedgie atômico (delas nas punks e das punks nelas) e socksuit.
// Tudo pastelão: ninguém perde a roupa, só o tecido branco estica. Só vale entre as lutadoras e as garotas punk
"use strict";
Object.assign(TX, {
  wedgie: P("WEDGIE ATÔMICO!", "ATOMIC WEDGIE!"), socksuit: P("SOCKSUIT!", "SOCKSUIT!"), soPunk: P("SÓ FUNCIONA NAS PUNKS!", "ONLY WORKS ON PUNKS!"), arisca: P("ELA ESTÁ ESPERTA!", "SHE'S ON TO YOU!"),
  solta: P("APERTE TUDO PARA SOLTAR!", "MASH TO BREAK FREE!"), escorrega: P("ESCORREGOU!", "SLIPPED!"), semBarra: P("SEM ENERGIA!", "NO ENERGY!"), bWedgie: P("WEDGIE", "WEDGIE"), bMeia: P("SOCKSUIT", "SOCKSUIT")
});
const BRAVA = [P("AGORA CHEGA!", "THAT DOES IT!"), P("MEU CABELO!", "MY HAIR!"), P("QUEM FOI?!", "WHO DID THAT?!"), P("VOCÊ ME PAGA!", "YOU'LL PAY FOR THIS!")], ALIVIO = [P("RASGOU, ENFIM!", "FINALLY, IT RIPPED!"), P("QUE CALOR AÍ DENTRO!", "SO HOT IN THERE!"), P("CHEGA DE MEIA!", "NO MORE SOCKS!")];
GOLPES.meia = { fr: [[29, 14], [30, 20], [0, 6]], hit: [], solta: 38, som: "", esp: 1 };
// quadros das folhas novas. capuz: <inimiga>_w; meia: socksuit (serve para todas, porque cobre a pessoa inteira)
const QZ = { capuz: { para: [1], anda: [2, 1, 3, 1], dor: 4, voa: 5, chao: 6, levanta: 1, bloqueia: 1, preso: 1 }, meia: { para: [0], anda: [1, 2, 3, 2], dor: 4, voa: 5, chao: 6, levanta: 10, bloqueia: 0, preso: 0 } };
const TIRO_MEIA = 56;
const ehPunk = v => v.lado === "i" && !!v.D.punk;
const folhaZ = e => { const [b, c] = (e.sprN || e.spr).split("_"), n = e.lado === "h" ? e.quem + "_w" : b + "_w" + (c ? "_" + c : ""); return window.ARTE.spr[n] ? n : null; };
const falaZ = (e, s, cor, o) => fx(0, e.x, e.z + 4, e.y + 106, Object.assign({ texto: s, cor: cor || "ouro", dur: 60, vy: .25, firme: 1 }, o));

// ---------------------------------------------------------------- roupa trocada por cima da folha normal (e a volta)
Object.assign(Lut.prototype, {
  vesteFolha(f) { if (!this.sprN) { this.sprN = this.spr; this.QN = this.Q; } this.spr = f; },
  veste(r, t) { this.vesteFolha(r === "meia" ? "socksuit" : folhaZ(this)); this.roupa = r; this.roupaT = t; if (this.lado === "i") { this.Q = QZ[r]; this.quer = null; this.rumo = null; this.gesto = null; } },
  despe() { if (!this.sprN) return; this.spr = this.sprN; if (this.QN) this.Q = this.QN; this.sprN = this.QN = this.roupa = null; },

  // ---- wedgie atômico: agarra por trás, puxa, salta e TLEC, o elástico vai parar na cabeça
  comecaWedgie(v) {
    this.soltar(); v.soltar(); this.at = v.at = null; const d = v.x >= this.x ? 1 : -1; Object.assign(this, { vit: v, dir: d, y: 0, vx: 0, vy: 0, correndo: false, quer: null }); Object.assign(v, { algoz: this, dir: d, y: 0, vx: 0, vy: 0, correndo: false, quer: null }); if (v.lado === "h") v.baseZ = { 2: 4, 3: 8 }[(/(\d)$/.exec(v.sprN || v.spr) || [])[1]] || 0;
    this.inv = Math.max(this.inv, 60); v.inv = 60; v.vesteFolha(folhaZ(v)); v.q = v.baseZ || 0; this.muda("wedgie"); v.muda("puxada"); Som.fx("agarra");
  },
  e_wedgie() {
    const v = this.vit, t = this.t, h = this.lado === "h"; if (!v || (t < 40 && v.est !== "puxada")) { this.y = 0; this.vit = null; this.muda("livre"); return; } const pose = (a, b) => { if (h) this.q = a; else { this.q = 0; this.desenho = { folha: folhaZ(this), q: b }; } };
    if (t <= 40) { const f = t < 8 ? .3 : 1, ax = v.x - this.dir * (t < 9 ? 27 : t < 30 ? 30 + (t - 9) * .7 : 40); this.x += (ax - this.x) * f; this.z += (v.z - .6 - this.z) * f; }
    if (t < 9) pose(14, 8); else if (t < 30) { if (t === 9) Som.fx("estica"); pose(29, 9); v.y = 15 * Math.min(1, (t - 9) / 12) + Math.sin(t * 1.4) * 1.5; if (t % 5 === 0) v.tremeX = 2; } else if (t < 40) { if (t === 30) Som.fx("pulo"); pose(30, 9); this.y = Math.sin((t - 30) / 20 * Math.PI) * 34; v.y = Math.max(0, 15 - (t - 30) * 1.2); }
    else if (t === 40) { pose(30, 9); this.estala(v); } else if (t < 54) { pose(30, 9); this.y = Math.max(0, 34 - (t - 40) * 4); } else { this.y = 0; pose(31, 10); if (h && (this.buf > 0 || this.bp > 0 || this.c.k.dir !== this.c.k.esq || this.c.k.cima !== this.c.k.baixo)) { this.vit = null; this.muda("livre"); return; } }
    if (t > (h ? 78 : 104)) { this.y = 0; this.vit = null; this.muda("livre"); }
  },
  estala(v) { // o elástico solta
    const d = this.dir; v.y = 0; v.algoz = null; v.inv = 0; v.branco = 3; Som.fx("estala"); Som.fx("boing"); V.tremor = 6; this.pausa = v.pausa = 7; v.tremeX = 7; fx(2, v.x, v.z + 1, 84, { dur: 10 }); fx(11, v.x, v.z + 2, 100, { dur: 46 }); falaZ(v, TX.wedgie, this.lado === "h" ? "ouro" : "verm", { dur: 64 });
    if (v.lado === "i") { J.nW = (J.nW || 0) + 1; v.autorZ = this; v.hp -= 16 * this.H.dano; J.mostraVida(v); this.ganha(1000); this.gauge = Math.min(100, this.gauge + 12); v.veste("capuz", v.chefe ? 170 : 330); v.muda("livre"); if (v.hp <= 0) v.leva(5, "derruba", d, this); }
    else { v.hp = Math.max(1, v.hp - 8 * [.6, .85, 1.1, 1.4][OPC.dif]); J.sofreu = 1; J.wT = [1500, 1000, 760, 540][OPC.dif]; Som.voz(v.quem, "dor"); v.roupa = "capuz"; v.capT = [120, 160, 190, 220][OPC.dif]; v.muda("capuz"); }
  },
  e_puxada() { this.q = this.baseZ || 0; const a = this.algoz; if (!a || a.est !== "wedgie" || a.vit !== this) { this.y = 0; this.algoz = null; this.muda("livre"); } },
  // a tira branca esticada, da cintura até a mão de quem puxa
  faixa(cx) {
    const a = this.algoz; if (!a || a.t < 3) return; const c = V.c, d = this.dir, h = a.lado === "h", M = a.t < 9 ? (h ? [34, 66] : [20, 50]) : a.t < 30 ? (h ? [-9, 80] : [2, 98]) : h ? [35, 71] : [16, 92], x0 = this.x - cx - d * 9, y0 = this.z - this.y - 47, x1 = a.x - cx + d * M[0], y1 = a.z - a.y - M[1], L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, treme = a.t > 9 ? Math.sin(a.t * 1.7) * 2.2 : 0, P0 = new Map();
    for (let i = 0; i <= L; i += .5) { const k = i / L, m = Math.sin(k * Math.PI), w = 5.6 - 2.6 * m + (k > .5 ? 0 : 1.4 * (1 - k * 2)), x = x0 + ux * i - uy * m * treme, y = y0 + uy * i + ux * m * treme, cos = L - i < 4; for (let o = -w; o <= w; o += .5) { const b = Math.abs(o) > w - 1, dobra = Math.abs(o + w * .3) < .6 || Math.abs(o - w * .45) < .5; P0.set(Math.round(x - uy * o) + "," + Math.round(y + ux * o), b ? "#3d3954" : cos ? (i % 2 < 1 ? "#d2cfe2" : "#ffffff") : dobra ? "#bab6d0" : "#f6f4fd"); } }
    for (const [q, cor] of P0) { const v = q.split(","); c.fillStyle = cor; c.fillRect(+v[0], +v[1], 1, 1); }
  }
});
{ const muda = Lut.prototype.muda; Lut.prototype.muda = function (e) { if (this.sprN && (this.lado === "h" ? !["puxada", "capuz", "tira"].includes(e) : !this.roupa && e !== "puxada")) this.despe(); muda.call(this, e); }; }

// ---------------------------------------------------------------- a lutadora
Object.assign(Heroina.prototype, {
  // a punk mais perto que dá para agarrar agora
  alvoZ() { let m = null, d = 1e9; for (const v of J.inim) { if (!ehPunk(v) || !v.vivo || v.hp <= 0 || v.inv > 0 || v.y > 0 || v.entrando || v.roupa || v.recusaW > 0 || (v.chefe && v.recusa > 0) || !["livre", "dor", "bloqueia", "ataque", "preso"].includes(v.est) || (v.preso && v.preso !== this)) continue; const dx = Math.abs(v.x - this.x), dz = Math.abs(v.z - this.z); if (dx > 72 || dz > 27 || !folhaZ(v)) continue; if (dx + dz * 2 < d) { d = dx + dz * 2; m = v; } } return m; },
  avisa(s, cor) { if (J.t - (this.avisoT || -99) < 50) return; this.avisoT = J.t; falaZ(this, s, cor || "cinza", { dur: 46 }); },
  tentaWedgie() {
    this.bw = 0; const v = this.alvoZ(); if (v) { this.comecaWedgie(v); return true; } const perto = J.inim.filter(i => i.vivo && i.hp > 0 && Math.abs(i.x - this.x) < 76 && Math.abs(i.z - this.z) < 28); if (perto.some(i => ehPunk(i) && !i.roupa && i.recusaW > 0)) this.avisa(TX.arisca, "azul"); else if (perto.length && !perto.some(ehPunk)) this.avisa(TX.soPunk, "azul");
    if (this.segura) return false; this.muda("tenta"); Som.fx("ar"); return true;
  },
  e_tenta() { this.q = 14; if (this.t < 7) this.x += this.dir * 1.6; if (this.t > 15) this.muda("livre"); },
  // meião gigante: usa a mesma barra azul do especial (ou um pouco de vida)
  lancaMeia() {
    this.bm = 0; let custo = 0; if (this.gauge < 100) { custo = Math.ceil(12 * (1 - this.gauge / 100)); if (this.hp <= custo) { this.avisa(TX.semBarra, "verm"); return false; } } this.hp -= custo; this.gauge = 0; this.soltar(); let m = null, d = 1e9; for (const v of J.inim) if (v.vivo && v.hp > 0 && !v.entrando) { const k = Math.abs(v.x - this.x) + Math.abs(v.z - this.z) * 2 + (ehPunk(v) && v.roupa !== "meia" ? 0 : 300); if (k < d) { d = k; m = v; } } if (m && Math.abs(m.x - this.x) > 4) this.dir = m.x > this.x ? 1 : -1;
    this.inv = Math.max(this.inv, 34); this.ataca("meia"); this.at.especial = 1; this.at.mira = m && ehPunk(m) ? m : null; Som.fx("carga"); return true;
  },
  // com o capuz na cabeça: anda torto, tromba nos outros e aperta tudo para se soltar
  e_capuz(k, ap) {
    const b = this.baseZ || 0, mx = k.dir - k.esq, mz = k.baixo - k.cima; let n = 0; for (const q of ["a", "b", "c", "d", "q", "e", "w", "m"]) if (ap[q]) n += 1; if (ap.esq || ap.dir) n += .5; if (n) { this.capT -= 16 * n; this.tremeX = 4; } this.buf = this.bp = this.bq = this.be = this.bw = this.bm = 0;
    if (mx) this.dir = mx; this.x += mx * this.H.vel * .5 + Math.sin(this.t * .09) * .7; this.z += mz * .5 + Math.cos(this.t * .07) * .35; this.q = b + 1 + ((this.t >> 3) & 1); if (this.t % 80 === 8) falaZ(this, TX.solta, "lima", { dur: 62, vy: .08 }); this.tromba(); if (--this.capT <= 0) { this.muda("tira"); Som.fx("estica"); }
  },
  e_tira() { this.q = (this.baseZ || 0) + 3; if (this.t % 4 === 0) this.tremeX = 2; if (this.t > 22) { Som.fx("estala"); fx(3, this.x - this.dir * 10, this.z + 1, 92, { folha: "meias", dur: 20, esc: .35, vy: 1 }); this.roupa = null; this.inv = 60; this.muda("livre"); } }
});
// quem anda às cegas tromba nos inimigos e derruba os dois
Lut.prototype.tromba = function () {
  if (this.batT > 0) { this.batT--; return; } for (const o of J.inim) { if (o === this || !o.vivo || o.hp <= 0 || o.D.voa || o.chefe || o.entrando || o.pesado || !["livre", "tonta"].includes(o.est) || Math.abs(o.x - this.x) > 19 || Math.abs(o.z - this.z) > 8) continue; const d = Math.sign(o.x - this.x) || this.dir, por = this.lado === "h" ? this : this.autorZ; this.batT = 100; fx(2, (o.x + this.x) / 2, this.z + 2, 76, { dur: 10 }); Som.fx("pancada"); Som.fx("boing"); o.leva(6, "derruba", d, por); if (this.lado === "i") this.leva(3, "derruba", -d, por); else this.x -= d * 12; return; }
};

// ---------------------------------------------------------------- a punk que levou
Object.assign(Inimigo.prototype, {
  podeW() { const h = this.alvo(); return J.wT <= 0 && !!h && !h.roupa && h.y <= 0 && h.inv <= 0 && !!folhaZ(this) && !!folhaZ(h) && ["livre", "ataque", "segura", "pega", "tenta", "dor"].includes(h.est) && !(h.at && h.at.especial); },
  e_tonta() {
    const meia = this.roupa === "meia"; if (J.travado) { this.y = 0; this.q = this.Q.para[0]; return; } if (this.roupaT <= 0) { this.y = 0; this.muda("tira"); Som.fx("estica"); return; }
    if (!this.rumo || --this.rumoT <= 0) { this.y = 0; this.rumoT = sorte(50, 105); this.rumo = [Math.random() < .5 ? -1 : 1, sorte(-.45, .45)]; this.gesto = meia && Math.random() < .55 ? escolha([7, 8, 9, 11]) : null; }
    this.dir = this.rumo[0]; if (this.gesto != null) { this.q = this.gesto; this.y = this.gesto === 8 ? Math.abs(Math.sin(this.rumoT * .16)) * 11 : 0; if (this.gesto === 8) this.x += this.dir * .5; if (this.gesto === 9 && Math.floor(this.rumoT) === 20) { Som.fx("boing"); this.tremeX = 5; } return; }
    const v = this.vel * (meia ? .55 : .7); this.x += this.dir * v; this.z += this.rumo[1] * v; this.passoAnda += .085; this.q = this.Q.anda[(this.passoAnda | 0) % 4]; if (this.x < J.cam + 24 || this.x > J.cam + V.W - 24) { this.rumo[0] = this.x < J.cam + 100 ? 1 : -1; this.x += this.rumo[0] * 3; }
    if (meia && Math.random() < .005) { falaZ(this, TX.escorrega, "branco", { dur: 40 }); Som.fx("rola"); this.leva(2, "derruba", -this.dir, this.autorZ); return; } this.tromba();
  },
  e_tira() {
    const meia = this.roupa === "meia"; this.y = 0; this.q = meia ? (this.t < 32 ? 9 : 7) : 7; if (this.t % 4 === 0) this.tremeX = 2; if (this.t < 46) return; Som.fx("estala"); falaZ(this, escolha(meia ? ALIVIO : BRAVA), "verm"); if (meia) { fx(5, this.x, this.z + 2, 50, { folha: "meias", dur: 26, cresce: .02 }); Som.fx("quebra"); } else fx(3, this.x - this.dir * 10, this.z + 1, 92, { folha: "meias", dur: 20, esc: .35, vy: 1 });
    this.roupa = null; this.recusaW = this.chefe ? 420 : 260; this.cd = 40; this.muda("livre");
  },
  // o meião gigante cai em cima, dá uma mexida e pronto: está vestida de meia
  engole(por) { this.soltar(); this.at = this.quer = this.roupa = null; Object.assign(this, { autorZ: por, y: 0, vx: 0, vy: 0, inv: 60 }); this.muda("engolida"); Som.fx("engole"); if (por) por.pausa = 3; },
  e_engolida() {
    this.q = this.Q.dor; if (this.t % 9 === 0) Som.fx("boing"); if (this.t < 46) return; const h = this.autorZ; J.nS = (J.nS || 0) + 1; fx(3, this.x, this.z + 2, 50, { folha: "meias", dur: 26, cresce: .015 }); Som.fx("puf"); Som.fx("estala"); V.tremor = 4; falaZ(this, TX.socksuit, "ouro", { dur: 64 }); this.hp -= 20 * (h ? h.H.dano : 1); J.mostraVida(this); if (h) h.ganha(1500); this.inv = 0; this.veste("meia", this.chefe ? 210 : 460); this.muda("livre"); if (this.hp <= 0) this.leva(5, "derruba", this.dir, h);
  },
  desenhaEngolida(cx) { const t = this.t, x = this.x - cx, f = Math.min(1, t / 9), b = t > 9 ? Math.sin(t * .9) * .1 : 0; if (t < 9) Lut.prototype.desenhar.call(this, cx); spr("meias", 2, x + b * 26, this.z - 53 - (1 - f) * 74, this.dir < 0, { giro: b, meio: 0, esc: .75 + f * .25 + Math.abs(b) * .5 }); }
});
Especiais.wedgie = (e, t) => { // ela avisa com um "!", dá o bote e, se pegar, puxa
  const p = [34, 26, 22, 18][OPC.dif], w = folhaZ(e); if (t === 1) { falaZ(e, "!", "verm", { dur: p, vy: 0 }); Som.fx("contagem"); } if (t < p) { e.q = 4; if (t % 4 === 0) e.tremeX = 1; return; } e.desenho = { folha: w, q: 8 };
  if (t < p + 15) { if (t === p) Som.fx("ar2"); e.x += e.dir * 3.7; for (const h of J.herois) if (h.vivo && h.atacavel() && !h.roupa && h.y <= 0 && folhaZ(h) && !(h.at && h.at.especial) && !["wedgie", "puxada", "desce"].includes(h.est) && Math.abs(h.x + e.dir * -14 - e.x) < 24 && Math.abs(h.z - e.z) < 10) { e.comecaWedgie(h); return; } } else if (t === p + 15) J.wT = Math.max(J.wT, 320); if (t > p + 38) e.muda("livre");
};
for (const n of ["faisca", "navalha", "vex"]) INIMIGOS[n].golpes.push({ esp: "wedgie", dist: 62, peso: n === "vex" ? 4 : 7 }); // nyx usa a mesma lista da vex
