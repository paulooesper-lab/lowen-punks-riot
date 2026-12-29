// Letras 5x7 desenhadas ponto a ponto, com acentos (vindas do Jurassic Staff 16-Bit)
"use strict";
const Letra = (() => {
  const F = "0000000000|00005F0000|0007000700|147F147F14|242A7F2A12|2313086462|3649562050|0008070300|001C224100|0041221C00|2A1C7F1C2A|08083E0808|0080703000|0808080808|0000606000|2010080402|3E5149453E|00427F4000|7249494946|2141494D33|1814127F10|2745454539|3C4A494931|4121110907|3649494936|464949291E|0000140000|0040340000|0008142241|1414141414|0041221408|0201590906|3E415D594E|7C1211127C|7F49494936|3E41414122|7F4141413E|7F49494941|7F09090901|3E41415173|7F0808087F|00417F4100|2040413F01|7F08142241|7F40404040|7F021C027F|7F0408107F|3E4141413E|7F09090906|3E4151215E|7F09192946|2649494932|03017F0103|3F4040403F|1F2040201F|3F4038403F|6314081463|0304780403|6159494D43".split("|");
  const AC = { "\u0301": [[3, -2], [2, -1]], "\u0300": [[1, -2], [2, -1]], "\u0302": [[2, -2], [1, -1], [3, -1]], "\u0303": [[1, -1], [2, -2], [3, -1], [4, -2]], "\u0327": [[2, 7], [3, 8]] };
  const cache = new Map();
  const COR = { branco: ["#ffffff", "#acacce"], ouro: ["#ffeea8", "#ffac34", "#ce7400"], azul: ["#cef0ff", "#74ace8"], verm: ["#ffce90", "#ff5734", "#ac1f1f"], verde: ["#eaffac", "#74ce57", "#349034"], rosa: ["#ffd6ee", "#ff6ab8", "#d8207c"], roxo: ["#ecd4ff", "#b47cff", "#7a34d8"], lima: ["#f4ffb0", "#b8f030", "#68a010"], cinza: ["#90909c", "#74747f"], preto: ["#000", "#000"] };
  function fazer(s, cor, grosso) {
    const cs = [...s.toUpperCase().normalize("NFD")], pt = []; let x = 1, av = grosso ? 8 : 6, base = 1;
    for (const ch of cs) {
      if (AC[ch]) { for (const [a, b] of AC[ch]) { pt.push([base + a, b]); if (grosso) pt.push([base + a + 1, b]); } continue; }
      if (ch.charCodeAt(0) >= 0x300 && ch.charCodeAt(0) < 0x370) continue;
      const g = F[ch.charCodeAt(0) - 32]; base = x; if (g) for (let i = 0; i < 5; i++) { const b = parseInt(g.substr(i * 2, 2), 16); for (let y = 0; y < 8; y++) if (b >> y & 1) { pt.push([x + i, y]); if (grosso) pt.push([x + i + 1, y]); } } x += av;
    }
    const [c, k] = novaTela(x + 1, 13), C = COR[cor] || COR.branco; k.fillStyle = "#000010";
    for (const [a, b] of pt) { k.fillRect(a - 1, b + 2, 3, 3); }
    for (const [a, b] of pt) { k.fillStyle = C[lim(Math.floor((b + 1) / 8 * C.length), 0, C.length - 1)]; k.fillRect(a, b + 3, 1, 1); }
    return c;
  }
  return {
    larg: (s, g) => [...s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")].length * (g ? 8 : 6) + 2,
    pôr(s, x, y, cor, g, alinha) { s = String(s); const id = s + "|" + cor + "|" + (g ? 1 : 0); let c = cache.get(id); if (!c) { if (cache.size > 400) cache.clear(); c = fazer(s, cor || "branco", g); cache.set(id, c); } if (alinha === "c") x -= c.width / 2; else if (alinha === "d") x -= c.width; V.c.drawImage(c, Math.round(x), Math.round(y) - 3); return c.width; },
    quebra(s, n) { const r = []; let l = ""; for (const p of s.split(" ")) { if ((l + " " + p).trim().length > n) { r.push(l); l = p; } else l = (l + " " + p).trim(); } if (l) r.push(l); return r; }
  };
})();
