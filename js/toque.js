// Celular: direcional, botões que mudam conforme a tela, tela cheia e proteção contra fechar o jogo sem querer
"use strict";
const TQ = {
  soco: P("SOCO", "PUNCH"), pulo: P("PULO", "JUMP"), espec: P("ESPEC.", "SPECIAL"), fogos: P("FOGOS", "FIRE<br>WORKS"), wedgie: P("WEDGIE", "WEDGIE"), meia: P("SOCK<br>SUIT", "SOCK<br>SUIT"), pausa: P("PAUSA", "PAUSE"), pular: P("PULAR", "SKIP"), voltar: P("VOLTAR", "BACK"), ok: P("OK", "OK"), segue: P("SEGUE", "NEXT"), traje: P("TRAJE", "OUTFIT"),
  balao: P("Aperte aqui para trocar a roupa", "Press here to change the outfit"), cheia: P("TELA CHEIA", "FULL SCREEN"), normal: P("SAIR DA TELA CHEIA", "EXIT FULL SCREEN"), vire: P("Vire o celular de lado para a tela ficar maior", "Turn your phone sideways for a bigger picture"),
  sairJogo: P("JOGO PAUSADO. PARA SAIR, VOLTE DE NOVO.", "GAME PAUSED. GO BACK AGAIN TO LEAVE."), sair: P("PARA SAIR, VOLTE DE NOVO.", "GO BACK AGAIN TO LEAVE.")
};
const Toque = {
  ult: "", quer: true, falhas: 0, pedindo: 0, // quer: a tela cheia entra sozinha com o celular deitado, até a pessoa desligar no botão
  // qual conjunto de botões serve agora
  estado() {
    const n = Tela.n; if (n === "jogo") return Tela.pausado ? "menu" : J.est === "contrato" ? "nada" : ["joga", "abre", "sai"].includes(J.est) ? "luta" : "segue";
    return n === "escolha" ? "escolha" : n === "cena" ? "cena" : n === "mapa" || n === "creditos" ? "segue" : n === "titulo" ? "nada" : "menu";
  },
  rotula() { // roda a cada quadro, mas só mexe na página quando muda alguma coisa
    const e = this.estado(), tr = e === "escolha" ? (OPC.trajes || {})[ORDEM[Tela.quem[0]]] || 0 : 0, h = e === "luta" && J.herois[0], alvo = h && ["livre", "segura"].includes(h.est) && h.alvoZ() ? 1 : 0, id = [e, tr, OPC.lingua, this.inteira, alvo].join(); if (id === this.ult) return; const era = this.ult.split(",")[0]; this.ult = id; const b = document.body, D = this.D, poe = (k, s) => { D[k].innerHTML = T(s); };
    b.dataset.tela = e; if (era === "luta" && e !== "luta") { Ctl.toque = {}; this.solta(); } poe("a", e === "luta" ? TQ.soco : e === "escolha" ? TQ.ok : TQ.segue); poe("b", TQ.pulo); poe("c", TQ.espec); poe("d", TQ.fogos); poe("w", TQ.wedgie); poe("m", TQ.meia); D.w.classList.toggle("pode", !!alvo); poe("st", e === "cena" ? TQ.pular : TQ.pausa); poe("vt", TQ.voltar); poe("balao", TQ.balao); poe("vire", TQ.vire); poe("cheia", this.inteira ? TQ.normal : TQ.cheia);
    D.tj.innerHTML = `<svg viewBox="0 0 30 26" aria-hidden="true"><path fill="#fff" d="M10 1l5 4 5-4 9 6-4 7-3-2v13H8V12l-3 2-4-7z"/><path stroke="#d8207c" stroke-width="2" d="M15 5v20"/></svg><span>${T(TQ.traje)}</span><small>${tr + 1} / 3</small>`;
  },
  solta() { this.D.bola.style.transform = ""; this.D.pad.classList.remove("corre"); },
  troca() { if (Tela.n !== "escolha" || Tela.pronto[0] || Tela.saindo) return; Tela.giraTraje(0, 1); document.body.classList.add("jatrocou"); },
  // o dedo no direcional: até a borda anda, passando da borda corre
  dedo(x, y) { const k = Ctl.toque; k.esq = x < -.3 ? 1 : 0; k.dir = x > .3 ? 1 : 0; k.cima = y < -.36 ? 1 : 0; k.baixo = y > .36 ? 1 : 0; k.r = Math.abs(x) > 1.05 ? 1 : 0; },
  montar() {
    const cel = !!window.CELULAR; let grosso = false; try { grosso = matchMedia("(pointer: coarse)").matches; } catch (e) { } if (!cel && !grosso) return; window.TOQUE = true; const d = document.getElementById("toque"), D = this.D = {}; document.body.classList.add("dedo"); if (cel) document.body.classList.add("celular");
    d.innerHTML = `<div id="pad"><div id="bola"></div></div><div class="bt a" data-b="a"></div><div class="bt b" data-b="b"></div><div class="bt c" data-b="c"></div><div class="bt d" data-b="d"></div><div class="bt w" data-b="w"></div><div class="bt m" data-b="m"></div><div class="bt st" data-b="st"></div><div class="bt vt" data-b="sai"></div><div class="balao"></div><div class="bt tj" role="button"></div><div class="bt cheia" role="button"></div><div id="vire"></div>`;
    D.pad = document.getElementById("pad"); D.bola = document.getElementById("bola"); D.vire = document.getElementById("vire"); for (const k of ["a", "b", "c", "d", "w", "m", "st", "vt", "balao", "tj", "cheia"]) D[k] = d.querySelector("." + k); if (!document.documentElement.requestFullscreen) D.cheia.hidden = true;
    const mov = e => { const t = [...e.touches].find(t => t.target === D.pad); if (!t) { for (const k of ["esq", "dir", "cima", "baixo", "r"]) Ctl.toque[k] = 0; this.solta(); return; } const r = D.pad.getBoundingClientRect(), x = (t.clientX - r.left) / r.width * 2 - 1, y = (t.clientY - r.top) / r.height * 2 - 1; this.dedo(x, y); D.pad.classList.toggle("corre", !!Ctl.toque.r); D.bola.style.transform = `translate(${lim(x, -1, 1) * 34}px,${lim(y, -1, 1) * 34}px)`; };
    for (const n of ["touchstart", "touchmove", "touchend", "touchcancel"]) D.pad.addEventListener(n, e => { e.preventDefault(); Som.iniciar(); mov(e); }, { passive: false });
    for (const b of d.querySelectorAll("[data-b]")) { const k = b.dataset.b; b.addEventListener("touchstart", e => { e.preventDefault(); Som.iniciar(); Ctl.toque[k] = 1; b.classList.add("on"); }, { passive: false }); for (const n of ["touchend", "touchcancel"]) b.addEventListener(n, e => { e.preventDefault(); Som.iniciar(); Ctl.toque[k] = 0; b.classList.remove("on"); }, { passive: false }); }
    D.tj.addEventListener("touchstart", e => { e.preventDefault(); Som.iniciar(); this.troca(); D.tj.classList.add("on"); }, { passive: false }); for (const n of ["touchend", "touchcancel"]) D.tj.addEventListener(n, () => D.tj.classList.remove("on")); D.tj.addEventListener("click", () => this.troca()); D.cheia.addEventListener("click", () => this.botao());
    V.cv.addEventListener("touchstart", e => { Som.iniciar(); if (this.estado() !== "luta") { const t = e.changedTouches[0]; Ctl.aponta(t.clientX, t.clientY); Ctl.rato.pulso.a = 1; } }, { passive: true }); V.cv.addEventListener("touchend", () => Som.iniciar(), { passive: true });
    document.addEventListener("visibilitychange", () => { Som.dorme(document.hidden); if (document.hidden) this.pausa(); }); if (cel) this.segura();
  },
  pausa() { if (Tela.n !== "jogo" || Tela.pausado || J.est !== "joga") return false; Tela.pausado = true; Tela.op = 0; Som.abafar(true); return true; },
  // ---------------------------------------------------------------- só na página de celular: tela cheia e botão de voltar do aparelho
  get inteira() { return !!document.fullscreenElement; },
  segura() {
    const deitado = () => innerWidth > innerHeight, instalado = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches, arma = () => { try { if (!(history.state && history.state.lpr)) history.pushState({ lpr: 1 }, ""); } catch (e) { } }; if (instalado) this.D.cheia.hidden = true; this.deitado = deitado; this.instalado = instalado;
    const solta = e => { arma(); if (e.target && e.target.closest && e.target.closest(".cheia")) return; if (this.quer && deitado() && this.falhas < 4) this.entra(); }; for (const n of ["pointerup", "touchend"]) addEventListener(n, solta, { capture: true, passive: true }); // depois do dedo levantar, que é quando o navegador deixa
    addEventListener("popstate", () => { if (history.state && history.state.lpr) return; const j = this.pausa(); this.recado(j ? TQ.sairJogo : TQ.sair); }); document.addEventListener("fullscreenchange", () => setTimeout(ajustar, 60)); addEventListener("orientationchange", () => setTimeout(ajustar, 200));
  },
  recado(s) { let r = document.getElementById("recado"); if (!r) { r = document.createElement("div"); r.id = "recado"; document.body.append(r); } r.textContent = T(s); r.hidden = false; clearTimeout(this.rT); this.rT = setTimeout(() => { r.hidden = true; }, 3200); },
  entra(gira) { const d = document.documentElement; if (!d.requestFullscreen || this.inteira || this.pedindo || this.instalado) return; this.pedindo = 1; const cansa = setTimeout(() => { this.pedindo = 0; this.falhas++; }, 1500); let p; try { p = d.requestFullscreen({ navigationUI: "hide" }); } catch (e) { p = Promise.reject(e); } Promise.resolve(p).then(() => { this.falhas = 0; if (gira) try { screen.orientation.lock("landscape").catch(() => { }); } catch (e) { } }).catch(() => { this.falhas++; }).finally(() => { clearTimeout(cansa); this.pedindo = 0; }); },
  botao() { if (this.inteira) { this.quer = false; document.exitFullscreen(); } else { this.quer = true; this.falhas = 0; this.entra(true); } }
};
