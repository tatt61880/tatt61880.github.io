(function () {
  'use strict';

  const logo = document.getElementById('logo');
  const header = logo.closest('header');
  const pageTitle = header.querySelector('.page-title');
  const icon = logo.querySelector('svg');
  const sources = [icon, ...header.querySelectorAll('.logo-t')];
  const colors = ['blue', 'purple', 'green', 'orange'].map((name) => ({
    color: `var(--logo-${name})`,
    background: `var(--logo-${name}-bg)`,
  }));
  const animations = [pinwheel, bigT, leapfrog];
  // 3種類の動きと4色を独立に進めると、12回で全組み合わせを一巡する。
  let completed = 0;

  function svg(tag, attributes = {}) {
    const element = document.createElementNS(icon.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  const layer = svg('svg', { id: 'logo-animation', 'aria-hidden': true });
  const cover = svg('rect', { width: '100%', height: '100%' });
  const mix = (a, b, t) => a + (b - a) * t;
  const progress = (t, start, end) => Math.min(1, Math.max(0, (t - start) / (end - start)));
  const arc = (t, start, end) => Math.sin(Math.PI * progress(t, start, end));
  function ease(t, start, end) {
    const x = progress(t, start, end);
    return x * x * (3 - 2 * x);
  }

  // タイトルが折り返されても、リンク先の見出しがヘッダーに隠れないようにする。
  function updateHeaderHeight() {
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }
  updateHeaderHeight();
  new ResizeObserver(updateHeaderHeight).observe(header);

  // スクロール後だけ href="" を付け、別タブでも同じページの先頭を開けるようにする。
  function updateTitleLink() {
    pageTitle.toggleAttribute('href', window.scrollY > 0);
  }
  updateTitleLink();
  window.addEventListener('scroll', updateTitleLink);
  window.addEventListener('pageshow', updateTitleLink);
  pageTitle.addEventListener('click', (event) => {
    if (!pageTitle.hasAttribute('href') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.hash = '';
    if (url.href !== location.href) {
      history.replaceState(history.state, '', url);
    }
    window.scrollTo({ top: 0 });
  });

  logo.disabled = false;
  logo.addEventListener('click', play);

  // ?logo=3 なら通常の3回目と同じ色・動きで自動再生する。
  const startAt = Number(new URLSearchParams(window.location.search).get('logo'));
  if (Number.isInteger(startAt) && startAt >= 1 && startAt <= animations.length * colors.length) {
    completed = startAt - 1;
    setLogoColor(colors[completed % colors.length]);
    requestAnimationFrame(play);
  }

  function setLogoColor({ color, background }) {
    logo.style.color = color;
    logo.style.backgroundColor = background;
  }

  function play() {
    if (layer.isConnected) return;

    // スクロール位置にかかわらず、ヘッダーの左上を描画の原点にする。
    const box = header.getBoundingClientRect();
    const room = window.innerHeight - box.height;
    const cell = Math.min(box.width / 7.65, (room - 12) / 6.2, 64);
    if (cell <= 0) return;
    const rowWidth = Math.min(box.width, cell * 8.5);
    const pitch = rowWidth * 0.227;
    const cx = box.width / 2;
    const cy = box.height + Math.min(room * 0.48, cell * 5.6);
    const origins = sources.map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { x: left + width / 2 - box.left, y: top + height / 2 - box.top, width };
    });
    const stage = svg('g');
    const pieces = sources.map((_, i) => {
      const { color } = colors[(completed + i) % colors.length];
      const group = svg('g', { fill: color });
      const path = icon.querySelector('path').cloneNode();
      group.append(path);
      stage.append(group);
      return { group, path, color, index: i };
    });
    const next = colors[(completed + 1) % colors.length];
    const animation = animations[completed % animations.length];
    const { draw, duration, still } = animation({ stage, pieces, row, cx, cy, cell, pitch, headerHeight: box.height });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controller = new AbortController();
    const { signal } = controller;
    let frame;

    layer.setAttribute('height', window.innerHeight);
    cover.setAttribute('y', box.height);
    layer.replaceChildren(cover, stage);
    header.append(layer);
    icon.style.opacity = '0';
    logo.style.setProperty('--next-bg', next.background);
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
    draw(reduced ? still : 0);
    frame = requestAnimationFrame(tick);

    function tick(now) {
      const t = now - start;
      if (t >= (reduced ? 1050 : duration)) {
        completed++;
        setLogoColor(next);
        cleanup();
        return;
      }
      if (!reduced) {
        draw(t);
        if (t >= duration - 210) logo.style.setProperty('--spread', ease(t, duration - 210, duration));
      }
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

    // 行きはロゴと3文字の順。帰りは最初の文字がロゴ、元のロゴが最後の文字になる。
    function row(phase, returning, arrange, rowY = cy) {
      cover.setAttribute('opacity', ease(phase, 65, 360));
      for (const [i, source] of sources.entries()) {
        const piece = pieces[returning ? (i + 1) % pieces.length : i];
        const origin = origins[i];
        const flight = progress(phase, 62 * i, 514 + 62 * i);
        const hop = arc(flight, 0, 0.245);
        const rowX = rowWidth / 2 + (i - 1.5) * pitch;
        const x = mix(origin.x, rowX, ease(flight, 0.235, 0.93 - 0.085 * i)) + (cx - rowWidth / 2) * ease(phase, 330, 700);
        const y = mix(origin.y, rowY, ease(flight, 0.11, 0.88)) - 5 * hop + 3.6 * arc(flight, 0.795, 1);

        // 文字の幅を残したまま、小文字のtをピースに置き換える。
        const change = i === 0 ? 1 : ease(flight, 0.23, 0.405);
        if (i !== 0) {
          const scale = 1 + 0.2 * hop + 0.17 * ease(flight, 0.14, 0.39);
          source.style.opacity = 1 - change;
          source.style.transform = `translate(${x - origin.x}px, ${y - origin.y}px) scale(${scale})`;
          source.style.color = `color-mix(in srgb, currentcolor, ${piece.color} ${100 * ease(flight, 0, 0.22)}%)`;
        }

        const first = i === 0 ? origin.width / 4 : origin.width / 2;
        const unit = mix(first, rowWidth * 0.06, ease(flight, 0.28, 0.91));
        const pose = { x, y, unit, angle: 0, sx: 1, sy: 1 - 0.075 * hop, flight };
        arrange(piece, i, pose);
        piece.group.setAttribute('opacity', change);
        piece.path.setAttribute('stroke-width', 0.073 * ease(flight, 0.39, 0.83));
        piece.group.setAttribute(
          'transform',
          `translate(${pose.x} ${pose.y}) rotate(${pose.angle}) scale(${pose.unit * pose.sx} ${pose.unit * pose.sy})`,
        );
      }
    }
  }

  function pinwheel({ stage, row, cx, cy, cell }) {
    // 横一列の左から順に上・左・下・右へ。ロゴのTは正立したまま上辺に入る。
    const slots = [
      [-0.5, -1, 0],
      [-1, 0.5, -90],
      [0.5, 1, 180],
      [1, -0.5, 90],
    ];
    const spinStart = 1735;
    const spinEnd = 2615;
    const spinDuration = 1100;
    const extra = spinDuration - (spinEnd - spinStart);
    return { draw, duration: 3900 + extra, still: 1400 };

    function draw(elapsed) {
      // 回転中の拡縮も含めてこの区間だけを引き伸ばし、前後の動きの速さは保つ。
      const t = elapsed - extra * progress(elapsed, spinStart, spinStart + spinDuration);
      const phase = Math.min(t, 1400) * (1 - progress(t, 2790, 3800));
      const fold = progress(phase, 750, 1200);
      const gap = 0.68 * (1 - ease(phase, 1210, 1390));
      // 450度回すと左→上→右→下→左。配置の切り替えと同時に角度を0度に戻す。
      const returning = t >= 2740;
      const spin = returning ? 0 : -8 * ease(t, 1570, spinStart) + 463 * ease(t, spinStart, spinEnd) - 5 * ease(t, spinEnd, 2740);
      const size = 1 + 0.033 * arc(t, 1390, 1550) - 0.063 * arc(t, 1630, 2650) + 0.018 * arc(t, 2630, 2765);
      stage.setAttribute('transform', `translate(${cx} ${cy}) rotate(${spin}) scale(${size}) translate(${-cx} ${-cy})`);
      row(phase, returning, (_, i, pose) => {
        const [dx, dy, angle] = slots[i];
        const side = Math.abs(dx) === 1;
        pose.x = mix(pose.x, cx + dx * cell * (side ? 1 + gap : 1), ease(fold, 0.35, 1));
        pose.y = mix(pose.y, cy + dy * cell * (side ? 1 : 1 + gap), side ? ease(fold, 0.1, 0.82) : ease(fold, 0, 0.68));
        pose.angle = angle * ease(fold, 0.12, 0.86);
        pose.unit = mix(pose.unit, cell, ease(fold, 0.4, 1));
      });
    }
  }

  function bigT({ stage, pieces, row, cx, cy, pitch }) {
    for (const piece of pieces) {
      piece.tiles = svg('g');
      piece.cells = Array.from({ length: 4 }, () => svg('rect', { width: 0.918, height: 0.918, rx: 0.075 }));
      piece.tiles.append(...piece.cells);
      piece.block = svg('rect', { x: -0.959, y: -0.959, width: 1.918, height: 1.918, rx: 0.094 });
      piece.group.append(piece.tiles, piece.block);
    }
    return { draw, duration: 4260, still: 2300 };

    function draw(t) {
      const phase = Math.min(t, 2100) * (1 - progress(t, 2540, 4160));
      const lock = ease(phase, 1940, 2080);
      const pulse = 1 + 0.037 * arc(t, 2080, 2260) - 0.008 * arc(t, 2260, 2380);
      stage.setAttribute('transform', `translate(${cx} ${cy}) scale(${pulse}) translate(${-cx} ${-cy})`);
      row(phase, t >= 2540, (piece, i, pose) => {
        const step = phase - 24 * i;
        const open = ease(step, 709, 790);
        const close = ease(step, 1300, 1390);
        piece.path.setAttribute('opacity', 1 - open);
        piece.block.setAttribute('opacity', close);
        piece.tiles.setAttribute('visibility', open > 0 && close < 1 ? 'visible' : 'hidden');
        if (open > 0 && close < 1) {
          // 右端を下ろしてZ、上下を半マスずつずらしてOにする。
          const fall = progress(step, 785, 970);
          const drop = fall * fall * (2 - fall) - 0.055 * arc(step, 970, 1055);
          const slide = ease(step, 1100, 1290) / 2;
          const positions = [
            [-1 + slide, -0.5],
            [slide, -0.5],
            [-slide, 0.5],
            [1 - slide, -0.5 + drop],
          ];
          piece.cells.forEach((cell, n) => {
            cell.setAttribute('x', positions[n][0] - 0.459);
            cell.setAttribute('y', positions[n][1] - 0.459);
          });
        }

        // 元のロゴが縦棒になり、分かれるときは右端に抜ける。
        const stem = piece.index === 0;
        const x = stem ? cx : cx + (piece.index - 2) * pitch;
        const y = cy + (stem ? 1 : -1) * pitch * (0.66 - 0.16 * lock);
        pose.x = mix(pose.x, x, ease(phase, 1580, 1940));
        pose.y = mix(pose.y, y, ease(phase, 1410, 1660));
        pose.unit = mix(pose.unit, 0.434 * pitch, ease(phase, 1490, 1870)) + lock * 0.066 * pitch;
      });
    }
  }

  function leapfrog({ stage, pieces, row, cy, pitch, headerHeight }) {
    // 画面が横長でも、前転中に上を向く縦棒が見出しにかからないようにする。
    const floor = Math.max(cy + 0.465 * pitch, headerHeight + 2.2 * pitch);
    // 踏み切り、着地、跳ぶ高さ、着地時の縮み具合。
    const jumps = [
      [910, 1360, 0.87, 0.215],
      [1480, 1980, 1.1, 0.215],
      [2100, 2725, 1.68, 0.27],
    ];
    const [lastTakeoff, landing] = jumps.at(-1);
    const returnAt = landing + 755;
    const duration = returnAt + 700;
    const parabola = (u) => 4 * u * (1 - u);
    for (const piece of pieces) {
      piece.shadow = svg('ellipse', { fill: piece.color, cy: floor + pitch * 0.319, ry: pitch * 0.029 });
      stage.prepend(piece.shadow);
    }
    return { draw, duration, still: 1730 };

    function draw(t) {
      const returning = t >= returnAt;
      row(
        Math.min(t, duration - t),
        returning,
        (piece, i, pose) => {
          let height = 0;
          let stretch = 1;
          if (!returning && i === 0) {
            // ロゴのTが踏み切るたびに少しずつ高く跳ぶ。
            stretch -= 0.23 * (ease(t, 729, 851) - ease(t, 851, 910));
            for (const [start, end, peak, squash] of jumps) {
              const u = progress(t, start, end);
              pose.x += pitch * mix(u, ease(u, 0, 1), 0.39);
              height += parabola(u) * peak;
              stretch += 0.078 * arc(u, 0, 0.33) + 0.062 * arc(u, 0.69, 1) - 0.038 * arc(u, 0.33, 0.69);
              stretch -= squash * arc(t, end, end + 120);
            }

            // 前転の勢いで着地前から傾き、横棒の右端が地面に着く45度で一拍おいて跳ね起きる。
            const after = t - landing;
            const tip = progress(after, -150, 170);
            pose.angle = 45 * (tip * tip * (2 - tip) - ease(after, 435, 655)) - 5 * arc(after, 170, 270);
            height += 0.18 * parabola(progress(after, 418, 670));
            stretch -= 0.1 * arc(after, 670, 750);
          } else if (!returning) {
            // 残りのTは順にかがんで左へくぐり、少し跳ねて戻る。
            const [start, end] = jumps[i - 1];
            const u = progress(t, start, end);
            pose.x -= pitch * ease(u, 0.08, 0.92);
            stretch -= 0.3 * (ease(u, 0.03, 0.35) - ease(u, 0.65, 0.98));
            height += 0.08 * parabola(progress(t, end - 4, end + 155));
            stretch += 0.048 * arc(t, end - 30, end + 62) - 0.06 * arc(t, end + 155, end + 249);
          }

          pose.sx = 1 - 0.44 * (stretch - 1);
          pose.sy *= stretch;
          const shadowWidth = pitch * 0.216 * pose.sx;
          const tilt = (pose.angle * Math.PI) / 180;
          let bottom = stretch;
          if (tilt > 0) {
            const sin = Math.sin(tilt);
            pose.x += 0.5 * pose.unit * sin;

            // 傾きに応じて、縦棒の足元と横棒の右端のうち低い方を接地点にする。
            const foot = 0.5 * pose.sx * sin + pose.sy * Math.cos(tilt);
            const arm = 1.5 * pose.sx * sin;
            bottom = Math.max(foot, arm);
          }
          pose.y += (1 - bottom) * pose.unit - height * pitch;

          // 最後のジャンプだけ、Tの重心（中心より1/4マス上）を軸に前方へ1回転する。
          if (i === 0 && t > lastTakeoff && t < landing) {
            const u = progress(t, lastTakeoff, landing);
            pose.angle += 360 * mix(u, ease(u, 0, 1), 0.45);
            const angle = (pose.angle * Math.PI) / 180;
            const offset = 0.25 * pose.unit * pose.sy;
            pose.x += offset * (Math.sin(tilt) - Math.sin(angle));
            pose.y += offset * (Math.cos(angle) - Math.cos(tilt));
          }

          piece.shadow.setAttribute('cx', pose.x);
          piece.shadow.setAttribute('rx', shadowWidth / (1 + height));
          piece.shadow.setAttribute('opacity', (0.27 * ease(pose.flight, 0.5, 0.89)) / (1 + height));
        },
        floor,
      );
    }
  }
})();
