(function () {
  'use strict';

  const contents = document.getElementById('contents');
  const logo = document.getElementById('logo');
  const icon = logo.querySelector('svg');
  const sources = [icon, ...document.querySelectorAll('.logo-t')];
  const colors = ['blue', 'purple', 'green', 'orange'].map((name) => ({
    color: `var(--logo-${name})`,
    background: `var(--logo-${name}-bg)`,
  }));
  let logoIndex = 0;

  // 横一列の左から順に上・左・下・右へ。ロゴのTは正立したまま上辺に入る。
  // 各ピースの中心座標（マス単位）と時計回りの回転角。
  const slots = [
    [-0.5, -1, 0],
    [-1, 0.5, -90],
    [0.5, 1, 180],
    [1, -0.5, 90],
  ];

  const layer = document.createElementNS(icon.namespaceURI, 'svg');
  layer.id = 'pinwheel';
  layer.setAttribute('aria-hidden', 'true');
  const cover = document.createElementNS(icon.namespaceURI, 'rect');
  cover.setAttribute('width', '100%');
  cover.setAttribute('height', '100%');
  layer.append(cover);
  const wheel = document.createElementNS(icon.namespaceURI, 'g');
  layer.append(wheel);
  const pieces = colors.map(({ color }) => {
    const piece = icon.querySelector('path').cloneNode();
    piece.style.fill = color;
    wheel.append(piece);
    return piece;
  });

  const mix = (a, b, t) => a + (b - a) * t;
  const progress = (t, start, end) => Math.min(1, Math.max(0, (t - start) / (end - start)));
  const arc = (t, start, end) => Math.sin(Math.PI * progress(t, start, end));
  function ease(t, start, end) {
    const x = progress(t, start, end);
    return x * x * (3 - 2 * x);
  }

  logo.disabled = false;
  logo.addEventListener('click', play);

  function play() {
    if (layer.isConnected) return;

    const box = contents.getBoundingClientRect();
    const header = logo.closest('header').getBoundingClientRect();
    const room = Math.min(window.innerHeight, box.bottom) - header.bottom;
    const cell = Math.min(box.width / 7.65, (room - 12) / 6.2, 64);
    if (cell <= 0) return;
    const rowWidth = Math.min(box.width, cell * 8.5);
    const cx = box.width / 2;
    const cy = header.height + Math.min(room * 0.48, cell * 5.6);
    const origins = sources.map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { x: left + width / 2 - box.left, y: top + height / 2 - box.top, width };
    });
    const next = (logoIndex + 1) % colors.length;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controller = new AbortController();
    const { signal } = controller;
    let frame;

    cover.setAttribute('y', header.height);
    contents.append(layer);
    icon.style.opacity = '0';
    logo.style.setProperty('--next-bg', colors[next].background);
    cover.addEventListener('click', cancel, { signal });
    window.addEventListener('resize', cancel, { signal });
    window.addEventListener('scroll', cancel, { signal });
    window.addEventListener('pagehide', cancel, { signal });
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' || event.key === 'Tab') cancel();
      },
      { signal },
    );

    const start = performance.now();
    draw(reduced ? 1400 : 0);
    frame = requestAnimationFrame(tick);

    function tick(now) {
      const t = now - start;
      if (t >= (reduced ? 1050 : 3900)) {
        logoIndex = next;
        logo.style.color = colors[next].color;
        logo.style.backgroundColor = colors[next].background;
        cleanup();
        return;
      }
      if (!reduced) draw(t);
      frame = requestAnimationFrame(tick);
    }

    function cancel() {
      cancelAnimationFrame(frame);
      cleanup();
    }

    function cleanup() {
      controller.abort();
      layer.remove();
      logo.style.removeProperty('--next-bg');
      logo.style.removeProperty('--spread');
      for (const source of sources) {
        source.style.removeProperty('opacity');
        source.style.removeProperty('color');
        source.style.removeProperty('transform');
      }
    }

    function draw(t) {
      // 集合の動きを逆にたどって、回転後の上辺のTをロゴにする。
      const phase = Math.min(t, 1400) * (1 - progress(t, 2790, 3800));
      const fold = progress(phase, 750, 1200);
      const gap = 0.68 * (1 - ease(phase, 1210, 1390));
      cover.setAttribute('opacity', ease(phase, 65, 360));

      // 450度回すと左→上→右→下→左。回転角を0度に戻すと同時に、同じ見た目になるよう配置をずらす。
      const returning = t >= 2740;
      const spin = returning ? 0 : -8 * ease(t, 1570, 1735) + 463 * ease(t, 1735, 2615) - 5 * ease(t, 2615, 2740);
      const size = 1 + 0.033 * arc(t, 1390, 1550) - 0.063 * arc(t, 1630, 2650) + 0.018 * arc(t, 2630, 2765);
      wheel.setAttribute('transform', `translate(${cx} ${cy}) rotate(${spin}) scale(${size}) translate(${-cx} ${-cy})`);
      if (t >= 3690) logo.style.setProperty('--spread', ease(t, 3690, 3900));

      for (const [i, source] of sources.entries()) {
        const index = ((returning ? next : logoIndex) + i) % colors.length;
        const piece = pieces[index];
        const origin = origins[i];
        const flight = progress(phase, 62 * i, 514 + 62 * i);
        const hop = arc(flight, 0, 0.245);
        const rowX = rowWidth * (0.5 + (i - 1.5) * 0.227);
        const x0 = mix(origin.x, rowX, ease(flight, 0.235, 0.93 - 0.085 * i)) + (cx - rowWidth / 2) * ease(phase, 330, 700);
        const y0 = mix(origin.y, cy, ease(flight, 0.11, 0.88)) - 5 * hop + 3.6 * arc(flight, 0.795, 1);

        // 文字の幅を残したまま、小文字のtをピースに置き換える。
        const change = i === 0 ? 1 : ease(flight, 0.23, 0.405);
        if (i !== 0) {
          const scale = 1 + 0.2 * hop + 0.17 * ease(flight, 0.14, 0.39);
          source.style.opacity = 1 - change;
          source.style.transform = `translate(${x0 - origin.x}px, ${y0 - origin.y}px) scale(${scale})`;
          source.style.color = `color-mix(in srgb, currentcolor, ${colors[index].color} ${100 * ease(flight, 0, 0.22)}%)`;
        }

        const [dx, dy, angle] = slots[i];
        const side = Math.abs(dx) === 1;
        const x = mix(x0, cx + dx * cell * (side ? 1 + gap : 1), ease(fold, 0.35, 1));
        const y = mix(y0, cy + dy * cell * (side ? 1 : 1 + gap), side ? ease(fold, 0.1, 0.82) : ease(fold, 0, 0.68));
        const turn = angle * ease(fold, 0.12, 0.86);
        const first = i === 0 ? origin.width / 4 : origin.width / 2;
        const unit = mix(mix(first, rowWidth * 0.06, ease(flight, 0.28, 0.91)), cell, ease(fold, 0.4, 1));
        piece.setAttribute('opacity', change);
        piece.setAttribute('stroke-width', 0.073 * ease(flight, 0.39, 0.83));
        piece.setAttribute('transform', `translate(${x} ${y}) rotate(${turn}) scale(${unit} ${unit * (1 - 0.075 * hop)})`);
      }
    }
  }
})();
