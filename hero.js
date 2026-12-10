/* Glyphs hero: a scope cycling through real glyphs while a decode log scrolls. */
(function () {
  const G = window.GlyphGen, art = document.getElementById('hero-art'), seed = WL.rnd() % 1000000;
  art.innerHTML = '<div class="scope"><img alt=""></div><div class="log"></div>';
  const img = art.querySelector('img'), log = art.querySelector('.log');
  let shown = null;
  WL.tappable(art.querySelector('.scope'), () => [[shown], 0]);
  let i = 1 + (WL.rnd() % 4000);
  const line = (t) => { const d = document.createElement('div'); d.textContent = t; log.appendChild(d); while (log.children.length > 5) log.firstChild.remove(); };
  function show() {
    const p = G.generatePiece(i, seed, 'any', { animate: true });
    img.src = WL.svgUrl(p.svg);
    shown = { name: G.characterName(i, seed), sub: 'Glyph #' + p.index, svg: p.svg, traits: p.traits, rarity: p.rarity };
    const hex = (Math.random() * 0xffffff | 0).toString(16).padStart(6, '0');
    line('> sig ' + hex + ' :: ' + G.characterName(i, seed));
    setTimeout(() => line('  core=' + p.traits.core + ' glitch=' + p.traits.glitch), 700);
    i += 7;
  }
  WL.gen = G;
  WL.pool = (n) => Array.from({ length: n }, () => { const idx = 1 + (WL.rnd() % 4000), p = G.generatePiece(idx, seed, 'any', { animate: true });
    return { name: G.characterName(idx, seed), sub: 'Glyph #' + idx, id: seed + ':' + idx, svg: p.svg, traits: p.traits, rarity: p.rarity }; });
  line('> booting decoder…');
  show(); setInterval(show, 3600);
})();
