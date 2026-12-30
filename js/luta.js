// Luta: heroínas, inimigos, chefes, projéteis, itens e efeitos. Coordenadas: x anda na fase, z é a linha do chão na tela (fundo -> frente), y é a altura
"use strict";
const GRAV = .27;

// ---------------------------------------------------------------- efeitos soltos
class Fx {
  constructor(q, x, z, y, o) { Object.assign(this, { q, x, z, y: y || 0, t: 0, dur: 12, vx: 0, vy: 0, vz: 0, esc: 1, cresce: 0, folha: "efeitos" }, o); }
  passo() { this.t++; this.x += this.vx; this.y += this.vy; this.z += this.vz; if (this.g) this.vy -= this.g; if (this.quique && this.y < 0) { this.y = 0; this.vy *= -.45; this.vx *= .6; } this.esc += this.cresce; return this.t < this.dur; }
  desenhar(cx) { const f = this.t / this.dur; if (this.pisca && this.t % 4 < 2) return; if (this.texto) { txt(this.texto, this.x - cx, this.z - this.y, this.cor || "ouro", 0, "c"); return; } const o = {}; if (this.esc !== 1) o.esc = this.esc; if (f > .6 && !this.firme) o.alfa = Math.max(0, 1 - (f - .6) / .4); if (this.giro) o.giro = this.t * this.giro; spr(this.folha, this.q, this.x - cx, this.z - this.y, this.vira, o); }
}
const fx = (q, x, z, y, o) => { const f = new Fx(q, x, z, y, o); J.fx.push(f); return f; };
const pontosEm = (n, x, z, y) => fx(0, x, z, y, { texto: String(n), dur: 40, vy: .5 });

// ---------------------------------------------------------------- lutador: o que heroína e inimigo têm em comum
class Lut {
  constructor(folha, x, z) { Object.assign(this, { spr: folha, x, z, y: 0, vx: 0, vy: 0, vz: 0, dir: 1, est: "livre", t: 0, q: 0, inv: 0, pausa: 0, at: null, alt: 84, larg: 0, passoAnda: 0, quedas: 0, tremeX: 0, branco: 0, preso: null, segura: null, vivo: true }); }
  muda(e) { this.est = e; this.t = 0; }
  soltar() { if (this.segura) { const s = this.segura; this.segura = null; s.preso = null; if (s.est === "preso") s.muda("livre"); } if (this.preso) { const p = this.preso; this.preso = null; p.segura = null; if (p.est === "segura") p.muda("livre"); } }
  corpo() { return this.est === "chao" ? [0, 16] : this.est === "voa" ? [this.y, this.y + 44] : [this.y, this.y + this.alt]; }
  atacavel() { return this.vivo && this.inv <= 0 && this.est !== "chao" && this.est !== "levanta" && this.est !== "morta" && this.est !== "some" && !(this.est === "voa" && this.quedas > 1); }
  golpe(g, o) { this.at = Object.assign({ g, t: 0, ja: new Set(), mult: 1 }, o); this.muda("ataque"); }
  // devolve o quadro do golpe no instante t (ou -1 no fim)
  quadroGolpe() { let t = this.at.t; for (const [q, d] of this.at.g.fr) { if (t < d) return q; t -= d; } return -1; }
  rodaGolpe() {
    const a = this.at, g = a.g, q = this.quadroGolpe(); if (q < 0) { this.at = null; this.muda(this.y > 0 ? "pulo" : "livre"); return false; } this.q = q;
    if (a.t === (g.fr.length > 1 && g.hit[0] ? Math.max(0, g.hit[0].de - 1) : 0) && g.som) Som.fx(g.som);
    if (g.mov && a.t >= g.mov[1] && a.t < g.mov[2]) { this.x += this.dir * g.mov[0] * (a.vel || 1); if (a.t % 7 === 0 && this.y <= 0) fx(4, this.x - this.dir * 16, this.z, 4, { dur: 14, vx: -this.dir * .4 }); } if (g.passo && a.t < 6) this.x += this.dir * g.passo;
    if (g.puloEm === a.t) this.vy = g.pulo;
    g.hit.forEach((h, i) => { if (a.t < h.de || a.t >= h.ate) return; for (const v of J.alvos(this)) { const id = v.id + ":" + i; if (a.ja.has(id) || !this.pega(v, h, a)) continue; a.ja.add(id); a.acertou = 1; this.bate(v, h, a); } if (this.lado === "h") J.quebraPerto(this, h, a); });
    a.t++; return true;
  }
  pega(v, h, a) {
    if (!v.atacavel()) return false; const alc = a && a.alc || 1, dx = (v.x - this.x) * this.dir, m = v.larg || 0; if (dx < h.x0 * alc - 10 - m || dx > h.x1 * alc + 8 + m) return false; if (Math.abs(v.z - this.z) > (h.z || 9)) return false;
    const [b0, b1] = v.corpo(); return this.y + h.y0 < b1 && this.y + h.y1 > b0;
  }
  bate(v, h, a) {
    const r = v.leva(h.dano * a.mult, h.tipo, h.x0 < -20 || h.tipo === "joga" ? Math.sign(v.x - this.x) || this.dir : h.x1 <= 6 ? -this.dir : this.dir, this); if (r === "nada") return; const forte = h.tipo !== "leve", y = Math.min(this.y + (h.y0 + h.y1) / 2 + sorte(-6, 6), v.y + v.alt - 14), x = (this.x + v.x) / 2 + Math.sign(v.x - this.x) * 8;
    if (r === "bloqueou") { fx(3, x, v.z + 1, y, { dur: 9 }); Som.fx("bloqueio"); this.pausa = 4; v.pausa = 4; return; }
    fx(forte ? h.tipo === "forte" ? 1 : 2 : 0, x, v.z + 1, y, { dur: 9 }); const p = h.tipo === "derruba" ? 7 : forte ? 5 : 3; this.pausa = p; v.pausa = p; v.tremeX = p; if (h.tipo === "derruba" && this.lado === "h") V.tremor = Math.max(V.tremor, 3);
    Som.fx(a.somHit || (h.tipo === "derruba" ? "pancada" : forte ? "soco2" : "soco")); if (a.usou) a.usou(v);
  }
  cair(dir, vx, vy) { this.soltar(); this.at = null; this.dir = -dir; this.vx = dir * vx; this.vy = vy; this.vz = 0; this.y = Math.max(this.y, 1); this.quedas++; this.quica = 1; this.muda("voa"); }
  fisicaVoo() { // caindo depois de um golpe
    this.x += this.vx; this.z += this.vz; this.y += this.vy; this.vy -= GRAV; if (this.y > 0) return; this.y = 0;
    if (J.caiFora(this)) return; if (this.quica && this.vy < -2.2) { this.quica = 0; this.vy = -this.vy * .38; this.vx *= .55; this.y = .5; fx(4, this.x, this.z, 3, { dur: 16 }); Som.fx("queda"); if (this.pesado) V.tremor = 6; return; } this.vy = 0; this.vx *= .4; this.arremessado = null; this.muda("chao");
  }
  desenhaSombra(cx, w) { const c = V.c, k = Math.max(.4, 1 - this.y / 160), L = (w || 21 + this.larg) * k; c.fillStyle = xadrez(9, "#05030c"); c.beginPath(); c.ellipse(Math.round(this.x - cx), Math.round(this.z), L, 5 * k, 0, 0, 7); c.fill(); }
  desenhar(cx) {
    const x = this.x - cx + (this.tremeX > 0 ? (this.tremeX % 2 ? 2 : -2) : 0), y = this.z - this.y, o = this.desenho || {}; const u = {}; if (this.branco > 0) { u.tinta = "#ffffff"; } else if (this.cromo) { u.tinta = this.cromo; u.modo = "cromo"; } if (o.giro) { u.giro = o.giro; u.meio = o.meio; }
    if (this.est === "puxada") this.faixa(cx); spr(o.folha || this.spr, o.q == null ? this.q : o.q, x, y, (this.dir < 0) !== !!o.vira, u);
  }
  reflexo(cx, k) { const o = this.desenho || {}, n = o.folha || this.spr, q = o.q == null ? this.q : o.q, f = quadro(n, q); if (f && this.y < 70 && this.est !== "engolida") spr(n, q, this.x - cx, this.z + this.y * .5 + 1, this.dir < 0, { alfa: k, espelho: .55 }); }
}

// ---------------------------------------------------------------- heroína
class Heroina extends Lut {
  constructor(quem, jog, x, z) { super(folhaHeroi(quem), x, z); Object.assign(this, { quem, jog, H: HEROINAS[quem], lado: "h", id: "h" + jog, hp: 100, hpMax: 100, hpV: 100, gauge: 100, vidas: OPC.vidas, pontos: 0, estrelas: 0, prox1: 30000, fogos: 1, combo: 0, comboT: 0, buf: 0, arma: null, toqueH: 0, toqueV: 0, correndo: false, porTras: false, joelhos: 0, bp: 0, bq: 0, be: 0, bw: 0, bm: 0, segA: 0, mira: false, porTecla: false, vxR: 0 }); }
  get c() { return Ctl.p[this.jog]; }
  ganha(n) { this.pontos += n; if (this.pontos >= this.prox1) { this.prox1 += 50000; this.vidas++; Som.fx("vida"); fx(0, this.x, this.z, 100, { texto: "1UP", cor: "lima", dur: 60, vy: .5 }); } if (this.pontos > OPC.recorde) OPC.recorde = this.pontos; }
  ataca(nome, o) { const h = this.H, e = nome === "investida" ? [1, 1.25, 1.5, 1.8][this.estrelas] : 1; this.golpe(GOLPES[nome], Object.assign({ nome, mult: h.dano * e, alc: h.alc, vel: nome === "investida" ? 1 + this.estrelas * .1 : 1 }, o)); }
  passo() {
    if (this.branco > 0) this.branco--; if (this.tremeX > 0) this.tremeX--; this.hpV = aprox(this.hpV, this.hp, .7); if (this.pausa > 0) { this.pausa--; if (!J.travado) this.guarda(this.c.k, this.c.ap); return; }
    this.t++; if (this.inv > 0) this.inv--; if (this.buf > 0) this.buf--; if (this.bp > 0) this.bp--; if (this.bq > 0) this.bq--; if (this.be > 0) this.be--; if (this.bw > 0) this.bw--; if (this.bm > 0) this.bm--; if (this.comboT > 0) this.comboT--; else this.combo = 0; if (this.gauge < 100 && this.est !== "morta") this.gauge = Math.min(100, this.gauge + .28); this.desenho = null; if (this.toqueH > 0) this.toqueH--; if (this.toqueV > 0) this.toqueV--;
    const { k, ap } = J.travado ? { k: vazio(), ap: vazio() } : this.c; this.guarda(k, ap); this["e_" + this.est](k, ap); if (this.est !== "voa" && this.est !== "morta") J.limitar(this);
  }
  // botão apertado um pouco antes da hora fica guardado; segurar o de bater repete o golpe
  guarda(k, ap) { if (ap.a) { this.buf = 10; this.segA = 0; this.mira = !!k.rato; } else if (!k.a) this.segA = 0; else if (++this.segA >= 14 && this.buf <= 0 && ["livre", "ataque", "segura", "joelhada"].includes(this.est)) this.buf = 6; if (ap.b) this.bp = 10; if (ap.q) this.bq = 10; if (ap.e) this.be = 10; if (ap.w) this.bw = 10; if (ap.m) this.bm = 10; }
  // no mouse, o clique vira a lutadora: para o único lado com inimigo perto ou, na dúvida, para o lado do cursor
  mirar() { const perto = d => J.alvos(this).some(v => v.vivo && v.hp > 0 && (v.x - this.x) * d > 0 && (v.x - this.x) * d < 80 && Math.abs(v.z - this.z) < 18), f = perto(this.dir), t = perto(-this.dir); if (f !== t) { if (t) this.dir = -this.dir; return; } const dx = Ctl.rato.x + J.cam - this.x; if (Math.abs(dx) > 14) this.dir = dx > 0 ? 1 : -1; }
  rolar(dx, dz) { this.bq = 0; this.vxR = dx; this.vz = dz; this.inv = Math.max(this.inv, 20); Som.fx("rola"); this.muda("rola"); }
  // ---- em pé
  e_livre(k, ap) {
    this.quedas = 0; const h = this.H, mx = k.dir - k.esq, mz = k.baixo - k.cima;
    if (ap.dir || ap.esq) { const d = ap.dir ? 1 : -1; if (this.toqueH > 0 && this.ultH === d) this.correndo = true; this.toqueH = 14; this.ultH = d; } if (!mx || (this.correndo && mx !== this.dir)) this.correndo = false; if (k.r && mx) this.correndo = this.porTecla = true; else if (this.porTecla) this.correndo = this.porTecla = false;
    if (ap.cima || ap.baixo) { const d = ap.baixo ? 1 : -1; if (this.toqueV > 0 && this.ultV === d) { this.toqueV = 0; this.rolar(0, d); return; } this.toqueV = 14; this.ultV = d; } if (this.bq > 0) { this.rolar(mx, mz || (mx ? 0 : this.z > (J.sec.z0 + J.z1) / 2 ? -1 : 1)); return; }
    if (ap.c && this.especial()) return; if (ap.d && this.chamaFogos()) return; if (this.bw > 0 && this.tentaWedgie()) return; if (this.bm > 0 && this.lancaMeia()) return;
    if (this.be > 0 || (ap.b && this.buf > 6)) { this.buf = this.bp = this.be = 0; this.ataca("atras"); return; }
    if (this.bp > 0) { this.bp = 0; if (this.segA >= 14) this.buf = 0; this.vy = h.pulo; this.vx = mx * (this.correndo ? h.corre : h.vel * 1.15); this.vz = 0; this.bateuAr = false; this.y = .1; Som.fx("pulo"); this.muda("pulo"); return; }
    if (this.buf > 0) { this.buf = 0; this.atacaPerto(k); return; }
    if (mx) this.dir = mx; const v = this.correndo ? h.corre : h.vel; this.x += mx * v; this.z += mz * v * .62;
    if (mx || mz) { this.passoAnda += this.correndo ? .19 : .13 * (h.vel / 1.6); this.q = this.correndo ? 20 + (this.passoAnda | 0) % 4 : 2 + (this.passoAnda | 0) % 6; if (this.correndo && this.t % 9 === 0) fx(4, this.x - this.dir * 14, this.z, 3, { dur: 12 }); if (mx) this.tentaAgarrar(mx); } else { this.q = (J.t >> 5) & 1; this.passoAnda = 0; }
  }
  atacaPerto(k) {
    const it = J.itemPerto(this); if (it && !this.correndo) { this.pegaItem = it; this.muda("pega"); return; } if (this.correndo) { this.correndo = false; this.ataca("investida"); return; } if (this.mira && k.dir === k.esq) this.mirar();
    if (this.arma) { const A = ARMAS[this.arma.tipo]; const g = Object.assign({}, GOLPES.arma, { hit: [Object.assign({}, GOLPES.arma.hit[0], { dano: A.dano, x1: A.x1 })] }); this.golpe(g, { nome: "arma", mult: this.H.dano, alc: 1, somHit: A.som, usou: () => { if (this.arma && --this.arma.dur <= 0) { fx(A.q, this.x + this.dir * 40, this.z, 60, { folha: "itens", dur: 30, vx: this.dir * 1.5, vy: 2, g: .2, giro: .3, pisca: 1 }); if (this.arma.tipo === "garrafa") Som.fx("vidro"); this.arma = null; } } }); return; }
    if (k && this.comboT > 0 && this.combo > 0) { const n = ["jab", "jab", "cruzado", "chute"][this.combo]; this.ataca(n); } else { this.combo = 0; this.ataca("jab"); }
  }
  especial() { const h = this.H; if (this.gauge < 100) { const custo = Math.ceil(12 * (1 - this.gauge / 100)); if (this.hp <= custo) return false; this.hp -= custo; } if (this.c.k.rato && this.c.k.dir === this.c.k.esq && this.est !== "segura") this.mirar(); this.gauge = 0; this.soltar(); this.inv = Math.max(this.inv, 34); this.ataca(h.esp); this.at.especial = 1; Som.fx("carga"); return true; }
  chamaFogos() { if (this.fogos <= 0 || J.van || !J.podeFogos()) return false; this.fogos--; J.chamaVan(this); return true; }
  e_ataque(k, ap) {
    const a = this.at; if (!this.rodaGolpe()) return; if (this.est !== "ataque") return; const n = a.nome;
    if (n === "grito" && a.t >= 10 && a.t < 34 && a.t % 6 === 4) { J.tiros.push(new Tiro("grito", this, { x: this.x + this.dir * 26, z: this.z, y: 62, vx: this.dir * 5.4, dur: 22 })); if (a.t === 10) Som.fx("grito"); V.tremor = 2; } if (n === "grito" && a.t === 10) Som.fx("grito"); if (n === "meia" && a.t === 15) { Som.fx("ar2"); J.tiros.push(new Tiro("meia", this, { x: this.x + this.dir * 26, z: this.z, y: 54, vx: this.dir * 4.8, dur: TIRO_MEIA, mira: a.mira })); }
    if (n === "guitarra" && a.t === 9) { fx(15, this.x + this.dir * 8, this.z + 1, 24, { dur: 16, esc: 1.7, giro: .3 }); Som.fx("acorde"); } if (n === "baixo" && a.t === 14) { fx(14, this.x + this.dir * 20, this.z + 1, 0, { dur: 26, esc: .8, cresce: .07 }); V.tremor = 12; Som.fx("grave"); } if (n === "baquetas" && a.t % 6 === 1 && a.t < 32) Som.fx("caixa");
    if (["jab", "cruzado", "chute"].includes(n)) { if (a.acertou && !a.contou) { a.contou = 1; this.combo = Math.min(3, this.combo + 1); if (n === "chute") this.combo = 0; this.comboT = 34; } if ((this.be > 0 && a.t > 4) || (ap.b && a.t <= 6 && this.segA < 14)) { this.at = null; this.buf = this.bp = this.be = 0; this.ataca("atras"); return; } if (a.t >= a.g.solta && (this.bp > 0 || this.bq > 0 || this.bw > 0 || this.bm > 0)) { this.at = null; this.muda("livre"); return; } if (a.t >= a.g.solta && this.buf > 0) { this.buf = 0; this.at = null; if (k.dir !== k.esq) this.dir = k.dir ? 1 : -1; this.atacaPerto(k); return; } }
    if (n === "investida" && this.estrelas >= 2 && a.t === 18) { this.ataca("chute", { mult: this.H.dano * 1.3 }); return; } if (ap.c && !a.especial && this.especial()) return;
  }
  // ---- no ar
  e_pulo(k, ap) {
    this.x += this.vx; this.y += this.vy; this.vy -= GRAV; if (k.dir !== k.esq) this.vx = aprox(this.vx, (k.dir - k.esq) * this.H.vel * 1.1, .06); if (!this.bateuAr) this.q = 12;
    if (this.buf > 0 && !this.bateuAr) { this.buf = 0; this.bateuAr = true; this.atAr = { g: { hit: [k.baixo ? { x0: -10, x1: 30, y0: -14, y1: 40, dano: 7, tipo: "forte", z: 12 } : { x0: 0, x1: 52, y0: 0, y1: 60, dano: 11, tipo: "derruba", z: 12 }] }, ja: new Set(), mult: this.H.dano, alc: this.H.alc }; this.q = k.baixo ? 12 : 13; Som.fx("ar2"); }
    if (this.bateuAr && this.vy > -7) { const a = this.atAr, h = a.g.hit[0]; for (const v of J.alvos(this)) if (!a.ja.has(v.id) && this.pega(v, h, a)) { a.ja.add(v.id); this.bate(v, h, a); } J.quebraPerto(this, h, a); }
    if (this.y <= 0) { this.y = 0; this.vy = 0; this.vx = 0; Som.fx("pouso"); fx(4, this.x, this.z, 3, { dur: 12 }); if (!J.caiFora(this)) this.muda("livre"); }
  }
  e_rola() { const n = 20; this.z += this.vz * 2.5; this.x += this.vxR * 3; this.q = 28; this.desenho = { giro: Math.floor(this.t / 5) * Math.PI / 2 * 1, meio: 26 }; if (this.t >= n) { this.muda("livre"); this.vz = this.vxR = 0; } }
  e_pega() { this.q = 28; if (this.t === 5 && this.pegaItem) { J.pegar(this, this.pegaItem); this.pegaItem = null; } if (this.t > 11) this.muda("livre"); }
  // ---- agarrar
  tentaAgarrar(d) {
    for (const v of J.alvos(this)) { if (!v.agarravel || !v.agarravel()) continue; const dx = (v.x - this.x) * d; if (dx > 2 && dx < 25 + v.larg && Math.abs(v.z - this.z) < 7) { this.correndo = false; this.segura = v; v.soltar(); v.preso = this; v.at = null; v.muda("preso"); this.dir = d; this.porTras = v.dir === d; this.joelhos = 0; this.muda("segura"); Som.fx("agarra"); return; } }
  }
  e_segura(k, ap) {
    const v = this.segura; if (!v || v.est !== "preso") { this.segura = null; this.muda("livre"); return; } this.q = 14; v.x = this.x + this.dir * (24 + v.larg * .6); v.z = this.z - .5; v.dir = this.porTras ? this.dir : -this.dir; const mx = k.dir - k.esq;
    if (this.t > (v.chefe ? 45 : 110)) { this.soltar(); v.muda("livre"); this.x -= this.dir * 14; this.muda("livre"); return; } if (ap.c && this.especial()) return; if (this.bw > 0 && this.tentaWedgie()) return; if (this.bm > 0 && this.lancaMeia()) return;
    if (ap.b) { this.salta = { x0: this.x, x1: v.x + this.dir * (24 + v.larg * .6) }; this.muda("salta"); Som.fx("pulo"); return; }
    if (this.be > 0) { this.be = this.buf = 0; this.arremessa(this.porTras ? 1.35 : 1); return; }
    if (this.buf > 0) { this.buf = 0; if (mx === -this.dir || this.porTras) { this.arremessa(this.porTras ? 1.35 : 1); return; } if (++this.joelhos >= 3) { this.soltar(); v.muda("livre"); this.ataca("cruzado"); this.at.g = Object.assign({}, this.at.g, { hit: [Object.assign({}, this.at.g.hit[0], { tipo: "derruba", dano: 12, x0: -4 })] }); return; } this.muda("joelhada"); this.golpeJ = 0; }
  }
  e_joelhada() { const v = this.segura; if (!v || v.est !== "preso") { this.segura = null; this.muda("livre"); return; } this.q = this.t < 11 ? 15 : 14; if (this.t === 3) { v.hp -= 8 * this.H.dano; v.branco = 3; v.pausa = 4; this.pausa = 4; v.q = 8; fx(1, (this.x + v.x) / 2, this.z + 1, 40, { dur: 8 }); Som.fx("soco2"); J.mostraVida(v); if (v.hp <= 0) { this.soltar(); v.leva(1, "derruba", this.dir, this); this.muda("livre"); return; } } if (this.t > 15) { const j = this.joelhos; this.muda("segura"); this.t = 30; this.joelhos = j; } }
  e_salta() { const n = 22, f = this.t / n, v = this.segura; if (!v || v.est !== "preso") { this.segura = null; this.y = 0; this.muda("livre"); return; } this.q = 12; this.x = this.salta.x0 + (this.salta.x1 - this.salta.x0) * f; this.y = Math.sin(f * Math.PI) * 70; if (this.t >= n) { this.y = 0; this.dir = -this.dir; this.porTras = !this.porTras; this.muda("segura"); } }
  arremessa(m) { const v = this.segura, d = -this.dir; this.soltar(); this.muda("arremesso"); this.dir = d; this.inv = 24; v.hp -= 18 * this.H.dano * m; J.mostraVida(v); v.x = this.x + d * 10; v.y = 30; v.cair(d, 4.2, 3.2); v.vz = (this.c.k.baixo - this.c.k.cima) * 1.3; v.arremessado = { por: this, ja: new Set([v.id]) }; Som.fx("ar2"); this.pausa = 3; }
  e_arremesso() { this.q = 16; if (this.t > 18) this.muda("livre"); }
  // ---- apanhar
  leva(d, tipo, dir, autor) {
    if (!this.atacavel()) return "nada"; d *= [.6, .85, 1.1, 1.4][OPC.dif]; this.hp -= d; this.branco = 3; this.soltar(); this.correndo = false; J.sofreu = 1; if (this.hp > 0 && tipo !== "derruba" && tipo !== "joga" && this.y <= 0) { this.at = null; this.x += dir * 4; this.durDor = tipo === "forte" ? 20 : 14; this.muda("dor"); this.q = 24; Som.voz(this.quem, "dor"); return "ok"; }
    if (this.arma && Math.random() < .7) this.largaArma(); this.cair(dir, tipo === "joga" ? 4 : 2.9, tipo === "joga" ? 4.4 : 3.7); Som.voz(this.quem, this.hp <= 0 ? "fim" : "dor"); if (this.hp <= 0) { this.hp = 0; V.tremor = 8; } return "ok";
  }
  largaArma() { if (!this.arma) return; J.itens.push(new Item(this.arma.tipo, this.x, this.z, { dur: this.arma.dur, y: 40, vy: 2.4, vx: -this.dir * 1.2 })); this.arma = null; }
  e_dor() { this.q = 24; if (this.t > this.durDor) this.muda("livre"); }
  e_voa(k, ap) { this.q = this.vy > -1.5 || this.y > 14 ? 25 : 26; if (ap.b && k.cima && this.vy < 0 && this.hp > 0 && this.y < 30) { this.y = 0; this.vy = 0; this.bp = 0; this.inv = 30; this.quedas = 0; Som.fx("pouso"); this.muda("livre"); return; } this.fisicaVoo(); J.limitar(this); }
  e_chao() { this.q = 26; if (this.hp <= 0) { if (this.t > 50) this.morre(); return; } if (this.t > 26) this.muda("levanta"); }
  e_levanta() { this.q = 27; this.inv = 40; if (this.t > 16) { this.quedas = 0; this.muda("livre"); } }
  morre() { this.vidas--; this.estrelas = 0; this.arma = null; if (this.vidas > 0) this.volta(); else { this.vivo = false; this.muda("morta"); J.caiu(this); } }
  volta() { this.hp = this.hpV = 100; this.gauge = 100; this.fogos = Math.max(this.fogos, 1); this.vivo = true; this.y = 190; this.vy = -2; this.x = lim(this.x, J.cam + 60, J.cam + V.W - 60); this.z = lim(this.z, J.sec.z0 + 14, J.z1 - 8); this.inv = 170; this.muda("desce"); J.relogio = 99; }
  e_desce() { this.q = 12; this.y += this.vy; this.vy -= .3; if (this.y <= 0) { this.y = 0; this.vy = 0; V.tremor = 10; Som.fx("grave"); fx(14, this.x, this.z + 1, 0, { dur: 24, cresce: .08 }); for (const v of J.inim) if (v.atacavel()) v.leva(4, "derruba", Math.sign(v.x - this.x) || 1, this); this.muda("livre"); } }
  e_morta() { }
  e_vitoria() { this.q = 31; }
  desenhar(cx) { if (this.est === "morta") return; if (this.inv > 0 && this.est !== "ataque" && this.est !== "rola" && J.est !== "abre" && J.t % 4 < 2 && (this.est === "livre" || this.est === "levanta" || this.est === "desce")) return; if (this.arma && !this.sprN && !["ataque", "wedgie"].includes(this.est)) this.desenhaArma(cx); super.desenhar(cx); if (this.arma && this.est === "ataque" && this.at && this.at.nome === "arma") this.desenhaArma(cx); }
  desenhaArma(cx) { // onde fica a mão em cada quadro (ajustado olhando as folhas)
    const M = { 29: [-12, 80, -.9], 30: [37, 70, .12] }[this.q] || (this.est === "livre" ? [15, 50, -1.05] : null); if (!M) return; const q = ARMAS[this.arma.tipo].q, f = quadro("itens", q); if (!f) return; const c = V.c; c.save(); c.translate(Math.round(this.x - cx + M[0] * this.dir), Math.round(this.z - this.y - M[1])); if (this.dir < 0) c.scale(-1, 1); c.rotate(M[2]); c.drawImage(IM.itens, f[0], f[1], f[2], f[3], -6, -f[3] / 2, f[2], f[3]); c.restore(); }
}

// ---------------------------------------------------------------- inimigo comum e chefe
let SERIE = 0;
class Inimigo extends Lut {
  constructor(tipo, x, z, o) {
    const [base] = tipo.split("_"), D = INIMIGOS[base]; super(D.spr || tipo, x, z); const nj = J.herois.length > 1 ? 1.25 : 1, hp = Math.round(D.hp * [.8, 1, 1.18, 1.35][OPC.dif] * (D.chefe ? nj : 1) * (D.chefe ? 1 : 1 + J.nf * .05));
    Object.assign(this, { tipo: base, D, lado: "i", id: "i" + (++SERIE), alt: D.alt, larg: D.larg || 0, hp, hpMax: hp, chefe: D.chefe, pesado: D.pesado || D.chefe, nome: D.nome || escolha(D.nomes), ret: D.ret, cd: sorte(20, 80), quer: null, meta: null, entrando: true, nivelY: 0 }, o); if (D.voa) this.nivelY = D.voa;
    if (base === "duble") { const q = o && o.copia || escolha(ORDEM); this.spr = folhaHeroi(q); this.copia = q; this.nome = P("DUBLÊ DE ", "FAKE ")[OPC.lingua] + q.toUpperCase(); this.cromo = "#b070ff"; const H = HEROINAS[q]; this.golpesD = [{ fr: GOLPES.jab.fr.map(([q, d], i) => [q, d + (i ? 10 : 0)]), hit: GOLPES.jab.hit, dist: 40, peso: 2, som: "ar" }, { fr: [[0, 12], [10, 15], [0, 14]], hit: [Object.assign({}, GOLPES.chute.hit[0], { de: 14, ate: 22, dano: 10 })], dist: 46, peso: 3, som: "ar2" }, { fr: [[20, 10], [19, 20], [0, 18]], hit: [{ de: 10, ate: 28, x0: 0, x1: 34, y0: 0, y1: 76, dano: 12, tipo: "derruba" }], mov: [4.6 * H.vel / 1.6, 8, 28], dist: 130, peso: 2, som: "investe" }]; }
    this.golpes = this.golpesD || D.golpes; this.vel = D.vel * [.88, 1, 1.1, 1.2][OPC.dif]; this.Q = D.voa ? { para: [0], anda: [0], dor: 2, voa: 2, chao: 2, levanta: 0, bloqueia: 0, preso: 2 } : base === "duble" ? { para: [0, 1], anda: [2, 3, 4, 5, 6, 7], dor: 24, voa: 25, chao: 26, levanta: 27, bloqueia: 0, preso: 24 } : { para: [0], anda: [1, 2, 3, 2], dor: 8, voa: 9, chao: 10, levanta: 11, bloqueia: D.chefe ? 0 : 7, preso: 8 };
  }
  agarravel() { return this.vivo && !this.roupa && !this.D.voa && this.y <= 0 && !this.entrando && (this.est === "livre" || this.est === "dor") && this.inv <= 0 && !(this.tipo === "tanque" && this.hp > this.hpMax * .6) && !(this.chefe && this.recusa > 0); }
  leva(d, tipo, dir, autor) {
    if (!this.atacavel()) return "nada"; if (this.roupa) { d *= 1.3; Som.fx("boing"); } if (this.hp > 0 && this.est === "livre" && this.D.bloqueia && this.y <= 0 && !this.costas(autor) && Math.random() < this.D.bloqueia && autor && !(autor.at && autor.at.especial)) { this.muda("bloqueia"); this.x += dir * 3; return "bloqueou"; }
    this.hp -= d; this.branco = 3; J.mostraVida(this); if (autor && autor.lado === "h") { autor.ganha(Math.round(d) * 10); autor.gauge = Math.min(100, autor.gauge + 1.5); } if (this.D.voa) { this.vx = dir * 2.4; if (this.hp <= 0) this.explode(autor); else this.muda("dor"); return "ok"; }
    const arm = this.est === "ataque" && this.at && this.at.g.armadura && this.hp > 0, firme = this.pesado && tipo !== "derruba" && tipo !== "joga" && this.est === "ataque"; if (arm || (firme && this.hp > 0)) return "ok"; this.danoSeg = (this.danoSeg || 0) + d;
    if (this.hp <= 0 || tipo === "derruba" || tipo === "joga" || this.y > 0) { const leve = this.tipo === "tanque" ? .7 : 1; this.quem = autor; this.cair(dir, (tipo === "joga" ? 4 : 2.7) * leve, (this.hp <= 0 ? 4.2 : 3.4) * leve); if (this.hp <= 0 && this.ultimoChefe()) J.camera = 50; if (this.chefe) this.recusa = 90; return "ok"; }
    this.soltar(); this.at = null; this.x += dir * (this.pesado ? 1 : 3); this.durDor = tipo === "forte" ? 26 : 19; this.quer = null; this.muda("dor"); return "ok";
  }
  ultimoChefe() { return this.chefe && !J.inim.some(i => i !== this && i.chefe && i.hp > 0); }
  costas(a) { return a && Math.sign(a.x - this.x) !== this.dir; }
  cair(dir, vx, vy) { super.cair(dir, vx, vy); if (J.sec.agua && !this.chefe && this.z > J.z1 - 24) this.vz = .95; } // na beira do trapiche, cai na água
  explode(autor) { this.vivo = false; this.muda("some"); this.fora = true; fx(6, this.x, this.z + 1, this.y, { dur: 18 }); fx(8, this.x, this.z, this.y + 10, { dur: 30, vy: .4 }); for (let i = 0; i < 3; i++) fx(9, this.x, this.z, this.y, { dur: 26, vx: sorte(-2, 2), vy: sorte(1, 3), g: .15 }); Som.fx("explode"); this.premio(autor); }
  premio(autor) { const h = autor && autor.lado === "h" ? autor : J.herois[0]; h.ganha(this.D.pontos); pontosEm(this.D.pontos, this.x, this.z, this.y + 60); if (this.item) J.itens.push(new Item(this.item, lim(this.x, J.cam + 30, J.cam + V.W - 30), lim(this.z, J.sec.z0 + 6, J.z1 - 6), { y: 30, vy: 2.6 })); }
  passo() {
    if (this.branco > 0) this.branco--; if (this.tremeX > 0) this.tremeX--; if (this.pausa > 0) { this.pausa--; return; } this.t++; if (this.inv > 0) this.inv--; if (this.cd > 0) this.cd--; if (this.recusa > 0) this.recusa--; if (this.recusaW > 0) this.recusaW--; if (this.roupaT > 0) this.roupaT--; this.desenho = null; if (this.hp <= 0 && this.est === "livre" && !this.D.voa) this.cair(-this.dir, 1.5, 3); if (this.roupa && this.est === "livre") this.muda("tonta"); this["e_" + this.est]();
    if (this.entrando) { if (this.x > J.cam + 22 && this.x < J.cam + V.W - 22 && this.y <= this.nivelY + 1) this.entrando = false; } else if (this.vivo && !["voa", "some"].includes(this.est)) J.limitar(this, 1);
  }
  alvo() { let m = null, d = 1e9; for (const h of J.herois) if (h.vivo && h.est !== "morta") { const k = Math.abs(h.x - this.x) + Math.abs(h.z - this.z) * 1.5 + (h.inv > 60 ? 200 : 0); if (k < d) { d = k; m = h; } } return m; }
  irPara(x, z, v) { const dx = x - this.x, dz = z - this.z; let a = 0; if (Math.abs(dx) > v) { this.x += Math.sign(dx) * v; a = 1; } if (Math.abs(dz) > v * .6) { this.z += Math.sign(dz) * v * .6; a = 1; } if (a) { this.passoAnda += .1 * v; this.q = this.Q.anda[(this.passoAnda | 0) % this.Q.anda.length]; if (this.D.patins && J.t % 8 === 0) fx(4, this.x, this.z, 2, { dur: 10 }); } else this.q = this.Q.para[(J.t >> 5) % this.Q.para.length]; return !a; }
  e_livre() {
    this.quedas = 0; this.danoSeg = 0; const h = this.alvo(), D = this.D; if (this.D.voa) this.y = this.nivelY + Math.sin((J.t + SERIE) * .08) * 5; if (!h || J.travado) { this.q = this.Q.para[0]; if (J.travado && this.entrando) this.irPara(lim(this.x, J.cam + 80, J.cam + V.W - 80), this.z, this.vel); return; }
    if (h.est !== "voa" || !this.quer) this.dir = h.x >= this.x ? 1 : -1; for (const o of J.inim) if (o !== this && o.vivo && o.est === "livre" && Math.abs(o.x - this.x) < 22 && Math.abs(o.z - this.z) < 9) { this.x += this.x >= o.x ? .5 : -.5; this.z += this.z >= o.z ? .35 : -.35; }
    if (!this.quer && this.cd <= 0 && !this.entrando && h.atacavel() && J.vagas(this)) { const L = this.golpes.filter(g => g.peso && (!g.esp || this.podeEsp(g))), dx = Math.abs(h.x - this.x); let tot = 0; const w = L.map(g => { const p = g.peso * (Math.abs(dx - g.dist) < 60 ? 1.6 : 1); tot += p; return p; }); let r = Math.random() * tot, i = 0; while (r > w[i] && i < L.length - 1) r -= w[i++]; this.quer = L[i]; this.querT = 0; }
    if (this.quer) { const g = this.quer; this.querT++; const s = this.x >= h.x ? 1 : -1, lx = lim(h.x + s * g.dist, J.cam + 18, J.cam + V.W - 18), perto = Math.abs(h.x - this.x) <= g.dist + 8 && (g.dist > 90 || Math.abs(h.x - this.x) > 8); this.irPara(perto && !(g.dist > 90) ? this.x : lx, h.z, this.vel * (this.chefe ? 1.15 : 1)); if (Math.abs(h.z - this.z) < 6 && (perto || Math.abs(this.x - lx) < 5)) { this.dir = h.x >= this.x ? 1 : -1; this.comeca(g); } else if (this.querT > 170) { this.quer = null; this.cd = 30; } return; }
    if (!this.meta || this.metaT-- <= 0) { const s = this.x >= h.x ? 1 : -1; this.metaT = sorte(40, 100); const l = Math.random() < .25 ? -s : s; this.meta = [lim(h.x + l * sorte(70, 140), J.cam + 24, J.cam + V.W - 24), lim(h.z + sorte(-34, 34), J.sec.z0, J.z1)]; } if (this.irPara(this.meta[0], this.meta[1], this.vel * .8) && this.metaT > 20) this.metaT = 20;
  }
  podeEsp(g) { return g.esp === "wedgie" ? this.podeW() : g.esp !== "comando" || J.inim.filter(i => i.vivo && !i.chefe).length < 2; }
  comeca(g) { this.quer = null; this.cd = sorte(50, 120) * [1.35, 1, .78, .6][OPC.dif] * (this.chefe ? .75 : 1); if (g.pula) { this.vy = 5.2; this.vx = this.dir * 2.7; this.y = .1; this.bateuAr = false; Som.fx("pulo"); this.muda("pulo"); return; } if (g.tiro) { this.tiro = g; this.muda("atira"); return; } if (g.esp) { this.espN = g.esp; this.muda("especial"); return; } this.golpe(g, { alc: 1 }); this.at.mult = 1; }
  e_ataque() { const g = this.at.g, a = this.at; if (g.pulo) { if (this.y > 0 || this.vy > 0) { this.y += this.vy; this.vy -= GRAV * .8; if (this.y <= 0) { this.y = 0; this.vy = 0; } } } if (!this.rodaGolpe()) return; if (g.gira) this.desenho = { vira: (a.t >> 2) & 1 }; if (this.D.patins && g.mov && a.t > g.mov[1] && a.t < g.mov[2] && (this.x < J.cam + 20 || this.x > J.cam + V.W - 20)) { a.t = Math.max(a.t, g.mov[2]); } }
  e_pulo() { this.q = 6; this.x += this.vx; this.y += this.vy; this.vy -= GRAV; if (this.vy < 1 && !this.bateuAr) { const h = { x0: 0, x1: 48, y0: 0, y1: 60, dano: 10, tipo: "derruba", z: 11 }; for (const v of J.alvos(this)) if (this.pega(v, h)) { this.bateuAr = true; this.bate(v, h, { mult: 1 }); break; } } if (this.y <= 0) { this.y = 0; this.vy = this.vx = 0; Som.fx("pouso"); this.muda("livre"); } }
  e_atira() { const g = this.tiro; this.q = this.t < g.prep - 6 ? 0 : 1; this.y = this.nivelY; if (this.t === g.prep) { J.tiros.push(new Tiro("faisca", this, { x: this.x + this.dir * 20, z: this.z, y: this.y - 2, vx: this.dir * 3.1, dur: 120 })); Som.fx("choque"); } if (this.t > g.prep + 22) this.muda("livre"); }
  e_especial() { Especiais[this.espN](this, this.t); }
  e_bloqueia() { this.q = this.Q.bloqueia; if (this.t > 20) { this.muda("livre"); this.cd = Math.min(this.cd, 10); } }
  e_preso() { this.q = this.Q.preso; if (!this.preso) { this.muda("livre"); return; } }
  e_dor() { this.q = this.D.voa ? 2 : this.Q.dor; if (this.D.voa) { this.x += this.vx; this.vx *= .9; } if (this.t > (this.durDor || 16)) { this.muda("livre"); if (this.chefe && this.danoSeg > 34) { this.inv = 30; this.recusa = 80; this.danoSeg = 0; this.cd = 0; } } }
  e_voa() { this.q = this.Q.voa; const A = this.arremessado; if (A) for (const v of J.inim) if (!A.ja.has(v.id) && v.atacavel() && Math.abs(v.x - this.x) < 28 && Math.abs(v.z - this.z) < 13 && this.y < 70) { A.ja.add(v.id); v.leva(10, "derruba", Math.sign(this.vx) || 1, A.por); Som.fx("pancada"); fx(2, v.x, v.z + 1, 40, { dur: 9 }); } this.fisicaVoo(); if (this.est === "voa" && !J.sec.elevador) this.x = lim(this.x, J.cam + 6, J.cam + V.W - 6); if (this.est === "voa") this.z = lim(this.z, J.sec.z0, J.sec.agua && !this.chefe ? 999 : J.z1); }
  e_chao() {
    this.q = this.Q.chao; if (this.hp <= 0) { if (this.t === 1) { this.premio(this.quem); if (this.D.punk) { fx(14, this.x, this.z + 1, 22, { folha: "itens", dur: 50, vx: -this.dir * 1.2, vy: 2.8, g: .16, quique: 1 }); fx(9, this.x, this.z + 1, 20, { dur: 18 }); Som.fx("choque"); } if (this.chefe) J.chefeCaiu(this); } const f = this.t >= 16 && this.folhaTreino(); if (this.chefe && !this.cromo) { if (f && this.t === 60) this.puf(f); this.q = !f || this.t < 60 ? (this.t > 60 ? 11 : this.Q.chao) : this.t < 120 ? 0 : 3; return; } if (f) { this.vivo = false; this.puf(f); this.muda("treino"); return; } if (this.t > 34) { this.vivo = false; if (this.t === 35) fx(11, this.x, this.z + 1, 10, { dur: 26, vy: .5 }); if (this.t > 70) this.fora = true; } return; }
    if (this.t > (this.chefe ? 22 : 38)) this.muda("levanta");
  }
  e_levanta() { this.q = this.Q.levanta; this.inv = 12; if (this.t > 18) { this.quedas = 0; this.muda("livre"); this.cd = Math.max(this.cd, 20); } }
  e_some() { this.fora = true; }
  // nocaute das garotas punk: o chip queima, a fumaça sobe e elas reaparecem de uniforme de treino, sem entender nada
  folhaTreino() { if (!this.D.treino) return null; if (/_t(_|$)/.test(this.spr)) return this.spr; const [b, c] = (this.sprN || this.spr).split("_"), n = b + "_t" + (c ? "_" + c : ""); return window.ARTE.spr[n] ? n : null; }
  puf(f) { this.sprN = this.roupa = null; this.spr = f; this.q = 0; this.branco = 0; this.fala = escolha(SUSTO); fx(5, this.x, this.z + 2, 26, { dur: 26, esc: 1.15, cresce: .012 }); for (let i = 0; i < 5; i++) fx(8, this.x + sorte(-20, 20), this.z + 3, sorte(8, 54), { dur: 26 + i * 5, esc: .8, cresce: .012, vx: sorte(-.5, .5), vy: sorte(.2, .7) }); fx(11, this.x, this.z + 4, 58, { dur: 44 }); Som.fx("puf"); }
  e_treino() {
    const t = this.t; if (t < 40) this.q = 0; else if (t < 76) { this.q = 1; if (t === 44) fx(0, this.x, this.z + 4, 96, { texto: this.fala, cor: "ouro", dur: 74, vy: .06, firme: 1 }); } else if (t < 112) this.q = this.nome.length % 2 ? 2 : 3;
    else { if (t === 112) { const h = this.alvo() || J.herois[0]; this.dir = h.x > this.x ? -1 : 1; Som.fx("rola"); } const g = t % 24; this.x += this.dir * 3.1; this.q = 4 + (g / 6 | 0); this.y = this.q & 1 ? 7 : 0; if (t % 12 === 0) fx(4, this.x - this.dir * 10, this.z, 3, { dur: 14 }); if (this.x < J.cam - 40 || this.x > J.cam + V.W + 40 || t > 500) this.fora = true; }
  }
  desenhar(cx) { if (this.est === "chao" && this.hp <= 0 && !(this.chefe && !this.cromo) && this.t > 34 && this.t % 4 < 2) return; if (this.est === "engolida") { this.desenhaEngolida(cx); return; } super.desenhar(cx); if (this.D.voa) { /* luz do drone */ V.c.fillStyle = J.t % 20 < 10 ? "#ff3040" : "#701018"; V.c.fillRect(Math.round(this.x - cx + this.dir * 14), Math.round(this.z - this.y - 12), 2, 2); } }
}

// ---------------------------------------------------------------- golpes especiais dos chefes
const Especiais = {
  pneu(e, t) { e.q = t < 34 ? 4 : t < 48 ? 5 : 0; if (t === 34) { J.tiros.push(new Tiro("pneu", e, { x: e.x + e.dir * 40, z: e.z, y: 70, vx: e.dir * 3.5, vy: 1, dur: 200 })); Som.fx("ar2"); if (e.hp < e.hpMax * .5) J.tiros.push(new Tiro("pneu", e, { x: e.x + e.dir * 40, z: lim(e.z + escolha([-26, 26]), J.sec.z0, J.z1), y: 90, vx: e.dir * 2.8, vy: 2.4, dur: 200 })); } if (t < 34 && t % 4 === 0) e.tremeX = 1; if (t > 66) e.muda("livre"); },
  arco(e, t) { e.q = t < 24 ? 0 : 6; if (t === 24) { Som.fx("choque"); } if (t >= 24 && t < 54) { if (t % 6 === 0) { fx(10, e.x + e.dir * 74, e.z + 1, 46, { dur: 6, vira: e.dir < 0 }); Som.fx("choque"); } const h = { x0: 0, x1: 130, y0: 0, y1: 80, dano: 12, tipo: "derruba", z: 9 }; for (const v of J.alvos(e)) if (e.pega(v, h)) e.bate(v, h, { mult: 1, somHit: "choque" }); } if (t > 72) e.muda("livre"); },
  raios(e, t) { e.q = t < 90 ? 6 : 0; if (t % 5 === 0 && t < 80) fx(9, e.x + e.dir * 20 + sorte(-10, 10), e.z + 1, 50 + sorte(-10, 10), { dur: 10 }); if (t === 10 || t === 34 || t === 58) { const h = e.alvo(); if (h) J.perigos.push(new Queda("raio", h.x + h.vx * 10, h.z)); } if (t > 100) e.muda("livre"); },
  rede(e, t) { e.q = t < 28 ? 6 : t < 44 ? 5 : 0; if (t === 28) { J.tiros.push(new Tiro("rede", e, { x: e.x + e.dir * 30, z: e.z, y: 58, vx: e.dir * 3.7, vy: .8, dur: 90 })); Som.fx("ar2"); } if (t > 60) e.muda("livre"); },
  microfonia(e, t) { e.q = t < 18 ? 4 : t < 70 ? 6 : 0; const n = e.hp < e.hpMax * .5 ? 3 : 2; if (t >= 18 && (t - 18) % 18 === 0 && (t - 18) / 18 < n) { Som.fx("microfonia"); V.tremor = 4; const h = e.alvo(); J.tiros.push(new Tiro("onda", e, { x: e.x + e.dir * 30, z: h ? lim(h.z, e.z - 26, e.z + 26) : e.z, y: 50, vx: e.dir * 3.6, dur: 120 })); } if (t > 88) e.muda("livre"); },
  comando(e, t) { e.q = 7; if (t === 20) { Som.fx("microfonia"); fx(14, e.x, e.z + 1, 0, { dur: 40, cresce: .1 }); const n = e.hp < e.hpMax * .4 ? 3 : 2; for (let i = 0; i < n; i++) J.nasce(escolha(["faisca", "faisca_b", "navalha", "slam_b", "roadie_c"]), i % 2 ? "e" : "d"); } if (t > 55) e.muda("livre"); }
};

// ---------------------------------------------------------------- coisas que voam ou rolam
class Tiro {
  constructor(tipo, dono, o) { Object.assign(this, { tipo, dono, t: 0, vy: 0, y: 0, ja: new Set(), vivo: true }, o); this.ini = this.x; }
  passo() {
    this.t++; this.x += this.vx; if (this.tipo === "pneu") { this.vy -= GRAV; this.y += this.vy; if (this.y < 0) { this.y = 0; this.vy = -this.vy * .5; if (this.vy > 1) Som.fx("pouso"); else this.vy = 0; } } else if (this.tipo === "rede") { this.vy -= .035; this.y += this.vy; } else if (this.mira && this.mira.vivo) this.z += lim(this.mira.z - this.z, -1.1, 1.1);
    const T = { meia: [24, -30, 34, 15, "derruba", 15], pneu: [16, 0, 40, 13, "derruba", 11], faisca: [12, -8, 10, 8, "forte", 9], grito: [30, -40, 40, 8, "derruba", 22], onda: [22, -40, 40, 12, "derruba", 13], rede: [18, -16, 20, 3, "rede", 11] }[this.tipo], [l, y0, y1, d, tp, zt] = T;
    for (const v of J.alvos(this.dono)) { if (this.ja.has(v.id) || !v.atacavel() || Math.abs(v.x - this.x) > l + 8 + v.larg || Math.abs(v.z - this.z) > zt) continue; const [b0, b1] = v.corpo(); if (this.y + y0 > b1 || this.y + y1 < b0) continue; this.ja.add(v.id); if (this.tipo === "meia" && ehPunk(v) && v.roupa !== "meia" && v.y <= 0 && window.ARTE.spr.socksuit) { v.engole(this.dono); this.vivo = false; continue; } if (tp === "rede") { v.leva(d, "forte", Math.sign(this.vx), this.dono); if (v.est === "dor") { v.durDor = 80; v.rede = 80; } this.vivo = false; Som.fx("agarra"); continue; } const m = this.tipo === "grito" ? this.dono.H.dano * 2.4 : this.tipo === "meia" ? this.dono.H.dano : 1, r = v.leva(d * m, tp, Math.sign(this.vx), this.dono); if (r !== "nada") { fx(2, v.x, v.z + 1, 46, { dur: 9 }); v.pausa = 5; v.tremeX = 5; Som.fx(this.tipo === "faisca" ? "choque" : "pancada"); } if (this.tipo === "faisca" || this.tipo === "pneu") this.vivo = false; }
    if (this.tipo === "pneu" && !this.vivo) J.itens.length < 9 && fx(8, this.x, this.z, 20, { dur: 20 }); return this.vivo && this.t < this.dur && this.x > J.cam - 60 && this.x < J.cam + V.W + 60;
  }
  desenhar(cx) { const x = this.x - cx, y = this.z - this.y, v = this.vx < 0, t = this.tipo; if (t === "pneu") spr("objetos", this.y > 12 || Math.abs(this.vx) < 3 ? 9 : 9, x, y, v, { giro: this.t * .22 * Math.sign(this.vx), meio: 21 }); else if (t === "faisca") spr("efeitos", 9, x, y, v, { esc: 1 + Math.sin(this.t) * .2 }); else if (t === "meia") spr("meias", this.t < 6 ? 4 : this.t < 16 ? 0 : 1, x, y + Math.sin(this.t * .5) * 3, v, { esc: Math.min(1.1, .6 + this.t * .04), alfa: this.t > this.dur - 10 ? (this.dur - this.t) / 10 : 1 }); else if (t === "rede") spr("itens", 16, x, y + 20, v, { giro: this.t * .1 }); else spr("efeitos", t === "grito" ? 12 : 13, x, y, !v, { esc: t === "grito" ? .7 + this.t * .03 : 1, alfa: t === "grito" ? 1 - this.t / this.dur * .6 : 1 }); }
}
// perigo que cai do alto: a sombra avisa antes
class Queda {
  constructor(tipo, x, z) { Object.assign(this, { tipo, x, z, t: 0, espera: tipo === "raio" ? 46 : 62 }); }
  passo() { this.t++; const E = this.espera; if (this.t === E) { if (this.tipo === "raio") { Som.fx("trovao"); V.flash = 5; V.corFlash = "#d8c8ff"; } else { Som.fx("pancada"); V.tremor = 8; fx(5, this.x, this.z, 12, { dur: 24 }); } for (const v of [...J.herois, ...J.inim]) if (v.atacavel() && !v.chefe && Math.abs(v.x - this.x) < 30 && Math.abs(v.z - this.z) < 14 && v.y < 60) { v.leva(14, "derruba", Math.sign(v.x - this.x) || 1, null); fx(2, v.x, v.z + 1, 40, { dur: 9 }); } } return this.t < E + (this.tipo === "raio" ? 14 : 40); }
  desenhar(cx) {
    const c = V.c, x = Math.round(this.x - cx), E = this.espera, f = Math.min(1, this.t / E); if (this.t < E) { c.strokeStyle = this.t % 8 < 4 ? "#ff4050" : "#ffd23c"; c.beginPath(); c.ellipse(x, this.z, 8 + 18 * f, 3 + 5 * f, 0, 0, 7); c.stroke(); c.fillStyle = xadrez(4 + 8 * f, "#05030c"); c.beginPath(); c.ellipse(x, this.z, 6 + 16 * f, 2 + 4 * f, 0, 0, 7); c.fill(); if (this.tipo !== "raio" && this.t > E - 16) spr("objetos", 9, x, this.z - (E - this.t) * 15); }
    else if (this.tipo === "raio") { if (this.t % 3) { c.strokeStyle = "#f4ecff"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + sorte(-20, 20), 0); for (let y = 24; y < this.z; y += 24) c.lineTo(x + sorte(-12, 12), y); c.lineTo(x, this.z); c.stroke(); c.lineWidth = 1; c.strokeStyle = "#a070ff"; c.stroke(); } } else if (this.t % 4 < 2 || this.t < E + 20) spr("objetos", 9, x, this.z);
  }
}
// pneu que atravessa a tela rolando (ferro-velho)
class Rolando { constructor(z, d) { this.z = z; this.d = d; this.x = d > 0 ? J.cam - 40 : J.cam + V.W + 40; this.t = 0; this.ja = new Set(); } passo() { this.t++; this.x += this.d * 3.2; if (this.t % 14 === 0) Som.fx("rola"); for (const v of [...J.herois, ...J.inim]) if (!this.ja.has(v.id) && v.atacavel() && !v.entrando && Math.abs(v.x - this.x) < 20 && Math.abs(v.z - this.z) < 9 && v.y < 32) { this.ja.add(v.id); v.leva(9, "derruba", this.d, null); Som.fx("pancada"); fx(2, v.x, v.z + 1, 24, { dur: 9 }); } return this.t < 220; } desenhar(cx) { spr("objetos", 9, this.x - cx, this.z, false, { giro: this.t * .16 * this.d, meio: 21 }); } }

// ---------------------------------------------------------------- itens no chão e objetos quebráveis
class Item {
  constructor(tipo, x, z, o) { Object.assign(this, { tipo, x, z, y: 0, vx: 0, vy: 0, t: 0, arma: ARMAS[tipo], D: ARMAS[tipo] || ITENS[tipo] }, o); if (this.arma && this.dur == null) this.dur = this.arma.dur; }
  passo() { this.t++; if (this.y > 0 || this.vy > 0) { this.x = lim(this.x + this.vx, J.cam + 16, J.cam + V.W - 16); this.y += this.vy; this.vy -= .2; if (this.y <= 0) { this.y = 0; if (this.vy < -1.4) this.vy *= -.4; else this.vy = 0; this.vx *= .5; } } return !this.pego; }
  desenhar(cx) { const f = quadro("itens", this.D.q); if (!f) return; V.c.fillStyle = xadrez(8, "#05030c"); V.c.beginPath(); V.c.ellipse(Math.round(this.x - cx), Math.round(this.z), f[2] / 2, 3, 0, 0, 7); V.c.fill(); spr("itens", this.D.q, this.x - cx, this.z - this.y + (this.arma ? 2 : 0), false, J.t % 50 < 5 ? { tinta: "#ffffff" } : null); }
}
class Objeto { constructor(tipo, x, z, item) { Object.assign(this, { tipo, x, z, item, D: OBJETOS[tipo], treme: 0, id: "o" + (++SERIE) }); } passo() { if (this.treme > 0) this.treme--; if (this.quebrado) this.quebrado++; return !(this.quebrado > 90); } quebra(h) { if (this.quebrado) return; this.quebrado = 1; Som.fx(this.D.som); Som.fx("quebra"); fx(5, this.x, this.z + 1, 14, { dur: 22 }); if (h.ganha) h.ganha(200); if (this.item) J.itens.push(new Item(this.item, this.x, this.z + 3, { y: 20, vy: 3 })); } desenhar(cx) { if (this.quebrado > 50 && this.quebrado % 4 < 2) return; spr("objetos", this.quebrado ? this.D.r : this.D.q, this.x - cx + (this.treme % 2), this.z); } }
