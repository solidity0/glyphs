/* Glyphs: decode the signal. Match the target glyph three times, then keep one of the glyphs you decoded. */
(function () {
  const G = window.GlyphGen, { stage, el, svgUrl, done, rnd, toast } = WL;
  const seed = rnd() % 1000000;
  let next = 1 + (rnd() % 5000), round = 0, decoded = [], busy = false;
  const ROUNDS = 3;

  document.head.appendChild(el('style', null, `
    .gl{padding:clamp(14px,3vw,24px);display:grid;gap:16px}
    .gl-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .gl-dots{display:flex;gap:8px}.gl-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--accent)}.gl-dots i.on{background:var(--accent)}
    .gl-target{width:min(56vw,230px);aspect-ratio:1;margin:0 auto;border-radius:16px;overflow:hidden;border:2px solid var(--accent);position:relative;animation:glitch 2.4s steps(1) infinite}
    .gl-target img,.gl-opt img{width:100%;height:100%;display:block;pointer-events:none}
    @keyframes glitch{0%,86%,100%{filter:none;transform:none}88%{filter:hue-rotate(80deg) contrast(1.6);transform:translateX(4px)}91%{filter:invert(.2);transform:translateX(-3px) skewX(4deg)}94%{filter:none;transform:translateY(2px)}}
    .gl-opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
    .gl-opt{aspect-ratio:1;border-radius:12px;overflow:hidden;border:2px solid #ffffff1a;cursor:pointer;padding:0;background:#000;touch-action:manipulation}
    .gl-opt:hover{border-color:var(--accent)}.gl-opt.right{border-color:#5dff9a;box-shadow:0 0 0 3px #5dff9a55}.gl-opt.wrong{border-color:#ff5a5a}
    .gl-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    @media(max-width:520px){.gl-opts{grid-template-columns:repeat(2,minmax(0,1fr))}}`));

  const box = el('div', 'gl'); stage.appendChild(box);
  const piece = (i) => G.generatePiece(i, seed, 'any');

  // decoys share the target's palette (and core when possible), so you have to read the shapes, not the colours
  function decoys(target) {
    const out = [], seen = new Set([JSON.stringify(target.traits)]);
    for (let tries = 0; tries < 400 && out.length < 3; tries++) {
      const i = next++, p = piece(i), k = JSON.stringify(p.traits);
      if (seen.has(k) || p.traits.palette !== target.traits.palette) continue;
      if (tries < 250 && p.traits.core !== target.traits.core && out.length < 2) continue;
      seen.add(k); out.push({ i, p });
    }
    while (out.length < 3) { const i = next++; out.push({ i, p: piece(i) }); }
    return out;
  }

  function showRound() {
    busy = false;
    const ti = next++, target = piece(ti);
    const opts = decoys(target); opts.splice(Math.floor(Math.random() * 4), 0, { i: ti, p: target });
    box.innerHTML = '<div class="gl-top"><p class="big">Signal ' + (round + 1) + ' of ' + ROUNDS + '</p><div class="gl-dots">' +
      Array.from({ length: ROUNDS }, (_, k) => '<i class="' + (k < round ? 'on' : '') + '"></i>').join('') + '</div></div>' +
      '<div class="gl-target"><img alt="Target glyph"></div><p class="muted" style="text-align:center">Find the exact match below.</p><div class="gl-opts"></div>';
    box.querySelector('.gl-target img').src = svgUrl(target.svg);
    const wrap = box.querySelector('.gl-opts');
    opts.forEach((o) => {
      const b = el('button', 'gl-opt'); b.type = 'button'; b.setAttribute('aria-label', 'Glyph option');
      const img = el('img'); img.alt = ''; img.src = svgUrl(o.p.svgStatic || o.p.svg); b.appendChild(img);
      b.onclick = () => {
        if (busy) return; busy = true;
        if (o.i === ti) {
          b.classList.add('right'); decoded.push(ti); round++;
          setTimeout(() => (round >= ROUNDS ? pick() : showRound()), 550);
        } else {
          b.classList.add('wrong'); box.querySelector('.gl-target').classList.add('shake');
          toast('Wrong glyph. New signal incoming');
          setTimeout(showRound, 900);
        }
      };
      wrap.appendChild(b);
    });
  }

  function pick() {
    box.innerHTML = '<p class="big">Signal decoded</p><p class="muted">Pick the glyph you want to keep.</p><div class="gl-pick"></div>';
    const wrap = box.querySelector('.gl-pick');
    decoded.forEach((i) => {
      const p = G.generatePiece(i, seed, 'any', { animate: true });
      const b = el('button', 'gl-opt'); b.type = 'button';
      const img = el('img'); img.alt = ''; img.src = svgUrl(p.svg); b.appendChild(img);
      b.onclick = () => done({ name: G.characterName(i, seed), id: seed + ':' + i, svg: p.svg, svgStatic: p.svgStatic, traits: p.traits });
      wrap.appendChild(b);
    });
  }

  function start() { round = 0; decoded = []; showRound(); }
  WL.onReplay = start;
  start();
})();
