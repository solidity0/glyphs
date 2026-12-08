/* Glyphs: intercept the signal. A glyph flashes on screen for a moment, then the signal drops.
   Pick it from memory out of look-alike decoys (same palette, and the same core when possible).
   Each round shows it for less time and adds more decoys, and there's a clock to answer.
   A wrong pick or a timeout burns a life; lose both and the decoder resets. */
(function () {
  const G = window.GlyphGen, { stage, el, svgUrl, done, rnd, toast } = WL;
  const seed = rnd() % 1000000;
  const ROUNDS = [{ show: 2600, opts: 4, answer: 9 }, { show: 1900, opts: 6, answer: 8 }, { show: 1300, opts: 8, answer: 7 }];
  let next = 1 + (rnd() % 5000), round = 0, lives = 2, decoded = [], timer = 0;

  document.head.appendChild(el('style', null, `
    .gl{padding:clamp(14px,3vw,24px);display:grid;gap:14px}
    .gl-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .gl-dots{display:flex;gap:8px;align-items:center}.gl-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--accent)}.gl-dots i.on{background:var(--accent)}
    .gl-lives{font:700 13px/1 ui-monospace,Menlo,monospace;color:var(--accent)}
    .gl-target{width:min(56vw,240px);aspect-ratio:1;margin:0 auto;border-radius:16px;overflow:hidden;border:2px solid var(--accent);position:relative;background:#000}
    .gl-target img,.gl-opt img{width:100%;height:100%;display:block;pointer-events:none}
    .gl-target .noise{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#fff1 0 2px,#0000 2px 4px),#000;display:grid;place-items:center;font:700 14px/1 ui-monospace,Menlo,monospace;color:var(--accent);letter-spacing:.2em;animation:static .12s steps(3) infinite}
    @keyframes static{50%{background-position:0 3px}}
    .gl-bar{height:4px;background:#ffffff18;border-radius:4px;overflow:hidden}.gl-bar i{display:block;height:100%;background:var(--accent);width:100%}
    .gl-opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
    .gl-opt{aspect-ratio:1;border-radius:12px;overflow:hidden;border:2px solid #ffffff1a;cursor:pointer;padding:0;background:#000;touch-action:manipulation}
    .gl-opt:hover{border-color:var(--accent)}.gl-opt.right{border-color:#5dff9a;box-shadow:0 0 0 3px #5dff9a55}.gl-opt.wrong{border-color:#ff5a5a}
    .gl-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .gl-center{text-align:center}
    @media(max-width:520px){.gl-opts{grid-template-columns:repeat(3,minmax(0,1fr))}}`));

  const box = el('div', 'gl'); stage.appendChild(box);
  const piece = (i) => G.generatePiece(i, seed, 'any');

  // decoys must share the palette; the closest ones also share the core shape, so colour alone never gives it away
  function decoys(target, count) {
    const out = [], seen = new Set([JSON.stringify(target.traits)]), loose = [];
    for (let tries = 0; tries < 900 && out.length < count; tries++) {
      const i = next++, p = piece(i), k = JSON.stringify(p.traits);
      if (seen.has(k) || p.traits.palette !== target.traits.palette) continue;
      seen.add(k);
      if (p.traits.core === target.traits.core) out.push({ i, p }); else loose.push({ i, p });
    }
    while (out.length < count && loose.length) out.push(loose.shift());
    while (out.length < count) { const i = next++; out.push({ i, p: piece(i) }); }
    return out;
  }

  const head = () => '<div class="gl-top"><p class="big">Signal ' + (round + 1) + ' of ' + ROUNDS.length + '</p><span class="gl-lives">' +
    'LIVES ' + '■'.repeat(lives) + '□'.repeat(2 - lives) + '</span><div class="gl-dots">' +
    ROUNDS.map((_, k) => '<i class="' + (k < round ? 'on' : '') + '"></i>').join('') + '</div></div>';

  function bar(ms) {
    const i = box.querySelector('.gl-bar i'); i.style.transition = 'none'; i.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transition = `width ${ms}ms linear`; i.style.width = '0%'; }));
  }

  function showRound() {
    clearTimeout(timer);
    const R = ROUNDS[round], ti = next++, target = piece(ti);
    box.innerHTML = head() + '<div class="gl-target"><img alt="Target glyph"></div><div class="gl-bar"><i></i></div><p class="muted gl-center">Memorize it. The signal drops in a moment.</p>';
    box.querySelector('.gl-target img').src = svgUrl(target.svgStatic || target.svg); // same still frame as the answers, so it's fair
    bar(R.show);
    timer = setTimeout(() => ask(ti, target, R), R.show);
  }

  function ask(ti, target, R) {
    const opts = decoys(target, R.opts - 1); opts.splice(Math.floor(Math.random() * R.opts), 0, { i: ti, p: target });
    box.innerHTML = head() + '<div class="gl-target"><div class="noise">SIGNAL LOST</div></div><div class="gl-bar"><i></i></div><p class="muted gl-center">Which one was it?</p><div class="gl-opts"></div>';
    const wrap = box.querySelector('.gl-opts'); let answered = false;
    bar(R.answer * 1000);
    timer = setTimeout(() => { if (!answered) { answered = true; miss('Too slow. The signal faded.'); } }, R.answer * 1000);
    opts.forEach((o) => {
      const b = el('button', 'gl-opt'); b.type = 'button'; b.setAttribute('aria-label', 'Glyph option');
      const img = el('img'); img.alt = ''; img.src = svgUrl(o.p.svgStatic || o.p.svg); b.appendChild(img);
      b.onclick = () => {
        if (answered) return; answered = true; clearTimeout(timer);
        if (o.i === ti) {
          b.classList.add('right'); decoded.push(ti); round++;
          setTimeout(() => (round >= ROUNDS.length ? pick() : showRound()), 600);
        } else {
          b.classList.add('wrong');
          wrap.querySelectorAll('.gl-opt')[opts.findIndex((x) => x.i === ti)].classList.add('right');
          setTimeout(() => miss('Wrong glyph.'), 900);
        }
      };
      wrap.appendChild(b);
    });
  }

  function miss(why) {
    lives--;
    if (lives <= 0) {
      box.innerHTML = '<p class="big">Decoder reset</p><p class="muted">Both lives gone. Focus on the shape and the cracks, not the colour.</p><div class="row"><button class="btn primary" type="button">Try again</button></div>';
      box.querySelector('button').onclick = start;
      return;
    }
    toast(why + ' One life left.');
    showRound();
  }

  function pick() {
    box.innerHTML = '<p class="big">Signal decoded</p><p class="muted">Tap the glyph you want to keep. It opens your whitelist application.</p><div class="gl-pick"></div>';
    const wrap = box.querySelector('.gl-pick');
    decoded.forEach((i) => {
      const p = G.generatePiece(i, seed, 'any', { animate: true });
      const b = el('button', 'gl-opt'); b.type = 'button';
      const img = el('img'); img.alt = ''; img.src = svgUrl(p.svg); b.appendChild(img);
      b.onclick = () => done({ name: G.characterName(i, seed), id: seed + ':' + i, svg: p.svg, svgStatic: p.svgStatic, traits: p.traits });
      wrap.appendChild(b);
    });
  }

  function start() {
    clearTimeout(timer); round = 0; lives = 2; decoded = [];
    box.innerHTML = '<p class="big">Intercept the signal</p><p class="muted">A glyph flashes for a moment. Remember it, then pick it out of the decoys.<br>3 signals, 2 lives.</p><div class="row"><button class="btn primary" type="button">Start decoding</button></div>';
    box.querySelector('button').onclick = showRound;
  }
  WL.onReplay = start;
  start();
})();
