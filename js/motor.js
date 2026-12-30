// Motor: tela de 480x270, imagens, sprites, controles (teclado, controle, toque) para uma ou duas pessoas
"use strict";
const V = { W: 480, H: 270, cv: null, c: null, tremor: 0, flash: 0, corFlash: "#fff" };
const IM = {}, lim = (v, a, b) => v < a ? a : v > b ? b : v, sorte = (a, b) => a + Math.random() * (b - a), escolha = a => a[Math.random() * a.length | 0], aprox = (v, a, p) => v < a ? Math.min(a, v + p) : Math.max(a, v - p);
const novaTela = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; };

// ---------------------------------------------------------------- opções guardadas no navegador
const OPC = { lingua: (navigator.language || "pt").toLowerCase().startsWith("pt") ? "pt" : "en", musica: 7, sons: 8, dif: 1, vidas: 3, liberada: 1, recorde: 0, finais: 0, sangue: 0 };
try { Object.assign(OPC, JSON.parse(localStorage.getItem("lowen-riot") || "{}")); } catch (e) { }
const guardar = () => { try { localStorage.setItem("lowen-riot", JSON.stringify(OPC)); } catch (e) { } };
const P = (pt, en) => ({ pt, en }), T = t => t == null ? "" : typeof t === "object" ? t[OPC.lingua] : String(t);
const txt = (s, x, y, cor, g, a) => Letra.pôr(T(s), x, y, cor, g, a);

// ---------------------------------------------------------------- carregar
function carregar(nome, src) { return new Promise(r => { const i = new Image(); i.onload = () => { IM[nome] = i; r(true); }; i.onerror = () => { console.warn("sem arte:", src); r(false); }; i.src = src + "?v=" + (window.VERSAO || 1); }); }
async function carregarTudo(prog) {
  const L = [], A = window.ARTE; for (const n in A.spr) L.push([n, `img/sprites/${n}.png`]); for (const n in A.fundo) L.push([n, `img/fundos/${n}.png`]); for (const n in A.cena) L.push([n, `img/cenas/${n}.png`]); for (const n in A.ret) L.push([n, n === "logo" ? "img/cenas/logo.png" : `img/retratos/${n}.png`]);
  let f = 0; await Promise.all(L.map(([n, a]) => carregar(n, a).then(() => { f++; prog && prog(f / L.length); })));
}

// ---------------------------------------------------------------- sprites
const TINTAS = {};
function tinta(nome, cor, modo) { // uma cópia do desenho inteira de uma cor (modo "source-in") ou só tingida ("multiply", "cromo")
  const id = nome + cor + (modo || ""); if (TINTAS[id]) return TINTAS[id]; const i = IM[nome]; if (!i) return null; const [c, x] = novaTela(i.width, i.height); x.drawImage(i, 0, 0);
  if (modo === "cromo") { x.globalCompositeOperation = "saturation"; x.fillStyle = "#777"; x.fillRect(0, 0, i.width, i.height); x.globalCompositeOperation = "overlay"; x.fillStyle = cor; x.fillRect(0, 0, i.width, i.height); x.globalCompositeOperation = "destination-in"; x.drawImage(i, 0, 0); }
  else if (modo) { x.globalCompositeOperation = modo; x.fillStyle = cor; x.fillRect(0, 0, i.width, i.height); x.globalCompositeOperation = "destination-in"; x.drawImage(i, 0, 0); } else { x.globalCompositeOperation = "source-in"; x.fillStyle = cor; x.fillRect(0, 0, i.width, i.height); }
  return TINTAS[id] = c;
}
const quadro = (nome, q) => { const a = window.ARTE.spr[nome]; return a && a[q]; };
// x,y = pés na tela. o: { tinta, modo, alfa, giro (rad), esc, cort (corta de baixo, em pixels), ax, ay }
function spr(nome, q, x, y, vira, o) {
  const f = quadro(nome, q); if (!f) return; const im = o && o.tinta ? tinta(nome, o.tinta, o.modo) : IM[nome]; if (!im) return; const c = V.c; x = Math.round(x); y = Math.round(y); let h = f[3]; if (o && o.cort) h = Math.max(0, h - o.cort); if (h <= 0) return;
  if (!vira && !(o && (o.giro || o.alfa != null || o.esc || o.espelho))) { c.drawImage(im, f[0], f[1], f[2], h, x - f[4], y - f[5], f[2], h); return; }
  c.save(); if (o && o.alfa != null) c.globalAlpha = o.alfa; c.translate(x, y); if (vira) c.scale(-1, 1); if (o && o.giro) { const m = o.meio == null ? f[5] / 2 : o.meio; c.translate(0, -m); c.rotate(o.giro); c.translate(0, m); } if (o && o.esc) c.scale(o.esc, o.esc); if (o && o.espelho) c.scale(1, -o.espelho);
  c.drawImage(im, f[0], f[1], f[2], h, -f[4], -f[5], f[2], h); c.restore();
}
function caixa(x, y, w, h, cor, borda) { const c = V.c; c.fillStyle = cor || "rgba(8,6,20,.86)"; c.fillRect(x, y, w, h); c.fillStyle = borda || "#ff4fa8"; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h); }
const XAD = {}; function xadrez(n, cor) { const id = n + cor; if (XAD[id]) return XAD[id]; const [c, x] = novaTela(4, 4), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; x.fillStyle = cor; for (let i = 0; i < 16; i++) if (B[i] < n) x.fillRect(i % 4, i >> 2, 1, 1); return XAD[id] = V.c.createPattern(c, "repeat"); }
function escurecer(k, cor) { if (k <= 0) return; V.c.fillStyle = k >= 1 ? cor || "#000" : xadrez(Math.ceil(k * 16), cor || "#000"); V.c.fillRect(0, 0, V.W, V.H); }
function imagem(nome, x, y) { const i = IM[nome]; if (i) V.c.drawImage(i, Math.round(x), Math.round(y)); else { V.c.fillStyle = "#1c1430"; V.c.fillRect(Math.round(x), Math.round(y), V.W, V.H); } }

// ---------------------------------------------------------------- controles
// a bate, b pula, c especial, d fogos, w wedgie, m socksuit, r corre (segurar), q rola, e arremessa ou golpeia para trás, st confirma e pausa, sai volta e pausa; rato = veio do mouse
const BOT = ["esq", "dir", "cima", "baixo", "a", "b", "c", "d", "st", "r", "q", "e", "w", "m", "sai"], vazio = () => ({ esq: 0, dir: 0, cima: 0, baixo: 0, a: 0, b: 0, c: 0, d: 0, st: 0, r: 0, q: 0, e: 0, w: 0, m: 0, sai: 0, rato: 0 });
const Ctl = {
  p: [{ k: vazio(), ap: vazio() }, { k: vazio(), ap: vazio() }], tec: {}, pulso: {}, toque: {}, dois: false, robo: [null, null], ultimo: "tec", rato: { x: 0, y: 0, bot: {}, pulso: {}, mexeu: 0, usado: 0 },
  M1: { KeyW: "cima", KeyS: "baixo", KeyA: "esq", KeyD: "dir", ArrowUp: "cima", ArrowDown: "baixo", ArrowLeft: "esq", ArrowRight: "dir", KeyJ: "a", KeyK: "b", KeyL: "c", KeyI: "d", KeyZ: "a", KeyX: "b", KeyC: "c", KeyV: "d", Space: "b", ShiftLeft: "r", ShiftRight: "r", KeyQ: "q", KeyO: "q", KeyE: "e", KeyU: "e", KeyR: "d", KeyF: "w", KeyG: "m", Digit1: "w", Digit2: "m", Enter: "st", Escape: "sai", KeyP: "st" },
  M2a: { KeyW: "cima", KeyS: "baixo", KeyA: "esq", KeyD: "dir", KeyF: "a", KeyG: "b", KeyH: "c", KeyT: "d", Space: "b", ShiftLeft: "r", KeyQ: "q", KeyE: "e", KeyR: "d", Digit1: "w", Digit2: "m", Escape: "sai", KeyP: "st" },
  M2b: { ArrowUp: "cima", ArrowDown: "baixo", ArrowLeft: "esq", ArrowRight: "dir", KeyK: "a", KeyL: "b", Semicolon: "c", KeyO: "d", KeyJ: "r", KeyI: "q", KeyU: "e", KeyN: "w", KeyM: "m", Numpad7: "w", Numpad8: "m", Numpad1: "a", Numpad2: "b", Numpad3: "c", Numpad0: "d", Numpad4: "q", Numpad5: "e", Numpad6: "r", Enter: "st" },
  iniciar() {
    addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (this.M1[e.code] || this.M2a[e.code] || this.M2b[e.code]) { this.tec[e.code] = 1; if (!e.repeat) this.pulso[e.code] = 1; this.ultimo = "tec"; e.preventDefault(); } Som.iniciar(); });
    addEventListener("keyup", e => { delete this.tec[e.code]; }); addEventListener("blur", () => { this.tec = {}; this.toque = {}; this.rato.bot = {}; }); addEventListener("pointerdown", () => Som.iniciar()); this.iniciarRato();
  },
  aponta(px, py) { const r = V.cv.getBoundingClientRect(), R = this.rato; R.x = (px - r.left) / r.width * V.W; R.y = (py - r.top) / r.height * V.H; R.mexeu = 1; },
  iniciarRato() { // esquerdo bate, direito especial, rodinha chama os fogos. O toque na tela também gera eventos de mouse, por isso o dedo é ignorado aqui
    const R = this.rato, B = ["a", "d", "c"]; let dedo = -9999; const eDedo = () => performance.now() - dedo < 900; addEventListener("touchstart", () => { dedo = performance.now(); }, { passive: true, capture: true });
    addEventListener("mousemove", e => { if (eDedo()) return; this.aponta(e.clientX, e.clientY); R.usado = 240; if (!e.buttons) R.bot = {}; });
    addEventListener("mousedown", e => { const b = B[e.button]; if (!b || eDedo()) return; if (e.button === 1) { e.preventDefault(); focus(); } this.aponta(e.clientX, e.clientY); R.usado = 240; R.bot[b] = 1; R.pulso[b] = 1; this.ultimo = "tec"; });
    addEventListener("mouseup", e => { R.bot[B[e.button]] = 0; }); addEventListener("contextmenu", e => e.preventDefault());
  },
  ler() {
    const n = [vazio(), vazio()], usa = (m, k) => { for (const t in this.tec) if (m[t]) k[m[t]] = 1; for (const t in this.pulso) if (m[t]) k[m[t]] = 1; };
    if (this.dois) { usa(this.M2a, n[0]); usa(this.M2b, n[1]); } else usa(this.M1, n[0]); this.pulso = {}; for (const t in this.toque) if (this.toque[t]) n[0][t] = 1; const R = this.rato; for (const t of ["a", "c", "d"]) if (R.bot[t] || R.pulso[t]) n[0][t] = n[0].rato = 1; R.pulso = {}; if (R.usado) R.usado--;
    let ps = []; if (!this.semPad) try { ps = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []; } catch (e) { this.semPad = 1; }
    ps.slice(0, 2).forEach((g, i) => { const k = n[this.dois ? (ps.length > 1 ? i : 1) : 0], b = j => g.buttons[j] && g.buttons[j].pressed, x = g.axes[0] || 0, y = g.axes[1] || 0; if (b(14) || x < -.4) k.esq = 1; if (b(15) || x > .4) k.dir = 1; if (b(12) || y < -.45) k.cima = 1; if (b(13) || y > .45) k.baixo = 1; if (b(2)) k.a = 1; if (b(0)) k.b = 1; if (b(1)) k.c = 1; if (b(3)) k.d = 1; if (b(7)) k.r = 1; if (b(4)) k.q = 1; if (b(5)) k.e = 1; if (b(6)) k.w = 1; if (b(8) || b(11)) k.m = 1; if (b(9)) k.st = 1; if (BOT.some(t => k[t])) this.ultimo = "pad"; });
    for (let i = 0; i < 2; i++) { if (this.robo[i]) Object.assign(n[i], this.robo[i]); const a = this.p[i].k, ap = {}; for (const t of BOT) ap[t] = n[i][t] && !a[t] ? 1 : 0; this.p[i] = { k: n[i], ap }; }
  },
  menu(t) { return this.p[0].ap[t] || this.p[1].ap[t]; }, ok() { return this.menu("a") || this.menu("st") || this.menu("b"); }, volta() { return this.menu("c") || this.menu("sai"); }
};
