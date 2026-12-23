(function () {
  'use strict';

  const button = document.querySelector('.profile-icon');
  const icon = button.querySelector('img');
  const dialog = document.getElementById('author-animation');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!dialog.showModal || !ctx || !window.QRCode) return;

  const duration = 6.5;
  // 隣り合う2体の体積比は6対1。
  const ratio = Math.cbrt(1 / 6);
  const palette = [
    ['#487ebb', '#4074ad', '#080973'],
    ['#03bcbc', '#02acad', '#26358b'],
    ['#04bd04', '#00ac0a', '#006019'],
  ];
  const mix = (a, b, u) => a + (b - a) * u;
  const clamp = (x) => Math.min(Math.max(x, 0), 1);
  function ease(t) {
    const u = clamp(t);
    return u * u * (3 - 2 * u);
  }

  function enable() {
    button.disabled = !icon.naturalWidth;
  }
  if (icon.complete) enable();
  else icon.addEventListener('load', enable, { once: true });
  button.addEventListener('click', play);

  function play(event) {
    if (dialog.open || !document.getElementById('logo-animation').hidden) return;
    const portrait = icon.getBoundingClientRect();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const { signal } = controller;
    const { scrollX, scrollY } = window;
    dialog.classList.toggle('from-pointer', event.detail > 0);
    dialog.showModal();
    const { clientWidth: w, clientHeight: h } = canvas;
    const density = Math.min(devicePixelRatio, 2, 2880 / Math.max(w, h));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    // 29マスと周囲4マスずつの余白を、描画バッファの整数ピクセルに合わせる。
    const stage = 37 * Math.max(1, Math.floor(Math.min(canvas.width, canvas.height, 540 * density) / 37));
    const draw = makeScene();
    icon.style.visibility = 'hidden';
    dialog.addEventListener('cancel', stop, { signal });
    dialog.addEventListener('click', stop, { signal });
    dialog.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Tab') stop();
      },
      { signal },
    );
    motion.addEventListener('change', stop, { signal });
    document.addEventListener('visibilitychange', stop, { signal });
    window.addEventListener(
      'scroll',
      () => {
        if (scrollX !== window.scrollX || scrollY !== window.scrollY) stop();
      },
      { signal },
    );
    for (const type of ['resize', 'orientationchange', 'pagehide']) window.addEventListener(type, stop, { signal });

    let frame;
    let timer;
    const start = performance.now();
    tick(start);

    function stop() {
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      icon.style.removeProperty('visibility');
      dialog.close();
      canvas.width = 0;
    }

    function tick(now) {
      const elapsed = Math.max(0, (now - start) / 1000);
      if (elapsed >= duration) return stop();
      // 完成後の約1.6秒は読み取り用の静止時間。その後は逆順で元の姿へ戻る。
      const t = motion.matches ? 3.4 : Math.min(elapsed, (duration - elapsed) * 2);
      const amount = ease(t / 0.58);
      const reveal = ease((t - 0.18) / 0.3);
      dialog.style.backgroundColor = 'rgb(255 255 255 / ' + ease(t / 0.35) + ')';
      const side = mix(portrait.width * density, stage, amount);
      const x = mix(portrait.left * density, Math.round((canvas.width - stage) / 2), amount);
      const y = mix(portrait.top * density, Math.round((canvas.height - stage) / 2), amount);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(side / 400, side / 400);
      if (reveal > 0) draw(t);
      if (reveal < 1) {
        ctx.globalAlpha = 1 - reveal;
        ctx.drawImage(icon, 0, 0, 400, 400);
      }
      ctx.restore();
      if (motion.matches) timer = setTimeout(stop, 2500);
      else frame = requestAnimationFrame(tick);
    }
  }

  // 入力中の文字列は使わず、ツール自身へのQRコードを独立して生成する。
  function makeScene() {
    const qr = new window.QRCode(3, window.QRErrorCorrectLevel.M);
    qr.addText('https://tatt61880.github.io/qr/');
    qr.make();
    const n = qr.getModuleCount();
    const span = n + 8;
    const unit = 400 / span;
    const near = 7.5;
    const far = span - near;
    const marks = [
      [near, far],
      [near, near],
      [far, near],
    ];
    const cells = [];
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        if (!qr.isDark(row, col)) continue;
        const x = col + 4;
        const y = row + 4;
        const dist = marks.map(([a, b]) => Math.hypot(x + 0.5 - a, y + 0.5 - b));
        if (marks.some(([a, b]) => Math.max(Math.abs(x + 0.5 - a), Math.abs(y + 0.5 - b)) <= 3)) continue;
        cells.push([x, y, Math.min(...dist)]);
      }
    }
    return (t) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 400, 400);
      ctx.clip();
      const ink = '#102554';
      // 3か所から広がる波が出会い、残りのマスが埋まる。
      ctx.save();
      ctx.scale(unit, unit);
      ctx.fillStyle = ink;
      if (t > 2.1) {
        for (const [x, y, d] of cells) {
          const k = ease((t - 2.1 - d * 0.038) / 0.21);
          if (k > 0) ctx.fillRect(x + (1 - k) / 2, y + (1 - k) / 2, k, k);
        }
      }
      ctx.restore();

      // 原画と同じ向きで3体を抜き出し、頭上の小さい子から飛び立たせる。
      const pull = ease((t - 0.33) / 0.42);
      let bottom = mix(360, 346, pull);
      for (const [i, [x, y]] of marks.entries()) {
        const initial = mix(102, 78, pull) * ratio ** i;
        const fly = ease((t - [0.82, 0.94, 0.76][i]) / 0.74);
        const arc = Math.sin(Math.PI * fly);
        const morph = ease((t - 1.78 + 0.08 * i) / 0.4);
        const size = mix(initial, 2.42 * unit, fly) * (1 - morph);
        const center = mix(214.5, x * unit, fly) + [20, -27, 21][i] * arc;
        const cy = mix(bottom - initial, y * unit, fly) - [5, 10, 25][i] * arc;
        if (size > 0.05) character(palette[i], cy + size, size, { center, eye: mix(65, cy - 25, fly), distance: 980 });
        bottom -= initial * 2;
        if (morph > 0) {
          ctx.save();
          ctx.scale(unit, unit);
          ctx.translate(x, y);
          const fade = ease((t - 2.1) / 0.45);
          // 7×7の外枠から内側へ変身させ、最後に全体を濃紺で統一する。
          const inner = 7 - 2 * morph;
          for (const color of [palette[i][0], ink]) {
            ctx.fillStyle = color;
            ctx.globalAlpha = color === ink ? fade : 1;
            ctx.beginPath();
            ctx.rect(-3.5, -3.5, 7, 7);
            ctx.rect(-inner / 2, -inner / 2, inner, inner);
            ctx.fill('evenodd');
            ctx.fillRect(-1.5 * morph, -1.5 * morph, 3 * morph, 3 * morph);
          }
          ctx.restore();
        }
      }
      ctx.restore();
    };
  }

  function character([front, side, ink], bottom, size, camera) {
    const { center, eye, distance } = camera;
    // 原画の向きは45度。前後も左右も同じ倍率で投影する。
    const halfDiagonal = size * Math.SQRT1_2;
    function point(a, b, z = 0.5) {
      const k = distance / (distance - halfDiagonal * (z - a));
      return [center + halfDiagonal * (a + z) * k, eye + (bottom + size * (b - 1) - eye) * k];
    }
    function face(color, ...points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...point(...p));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const y = bottom - size;
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.032;
    if (eye > y) {
      for (const a of [-1.5, 0.5]) face(side, [a, 0], [a + 1, 0], [a + 1, 0, -0.5], [a, 0, -0.5]);
    }

    const hand = 0.92;
    const reach = 1;
    ctx.lineWidth = size * 0.016;
    face('#918845', [0.5, 0], [0.5, 0, 0.16], [hand, reach, 0.16], [hand, reach]);
    ctx.lineWidth = size * 0.032;
    face(side, [-0.5, 0], [-0.5, 1], [-0.5, 1, -0.5], [-0.5, 0, -0.5]);
    ctx.lineWidth = size * 0.016;
    face('#ffff8a', [-0.5, 0], [-0.5, 0, 0.16], [-hand, reach, 0.16], [-hand, reach]);
    ctx.lineWidth = size * 0.032;
    face(side, [-1.5, -1], [-1.5, 0], [-1.5, 0, -0.5], [-1.5, -1, -0.5]);
    if (eye < y - size) {
      ctx.lineWidth = size * 0.008;
      face(front, [-1.5, -1], [1.5, -1], [1.5, -1, -0.5], [-1.5, -1, -0.5]);
      ctx.lineWidth = size * 0.032;
    }
    face(front, [-1.5, -1], [1.5, -1], [1.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1], [-0.5, 0], [-1.5, 0]);
    ctx.lineWidth = size * 0.014;
    face('#bbbb5d', [-1.5, -0.79], [-1.5, -0.4], [-1.5, -0.4, 0.18], [-1.5, -0.79, 0.18]);
    for (const a of [-0.5, 0.1]) face('#bbbb5d', [a, 1, 0.72], [a + 0.4, 1, 0.72], [a + 0.4, 0.5, 0.72], [a, 0.5, 0.72]);
    for (const a of [-0.79, 0.79]) face(ink, [a - 0.085, -0.74], [a + 0.085, -0.74], [a + 0.085, -0.37], [a - 0.085, -0.37]);
    ctx.lineWidth = size * 0.044;
    ctx.beginPath();
    ctx.moveTo(...point(-0.24, -0.24));
    ctx.quadraticCurveTo(...point(0, -0.01), ...point(0.24, -0.24));
    ctx.stroke();
  }
})();
