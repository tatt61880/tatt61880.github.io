(function () {
  'use strict';

  const button = document.querySelector('.profile-icon');
  const icon = button.querySelector('img');
  const dialog = document.getElementById('author-animation');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!dialog.showModal || !ctx) return;

  const duration = 6.8;
  // 隣り合う2体の体積比は6対1。青から頭上へたどると8色で一周する。
  const ratio = Math.cbrt(1 / 6);
  const palette = [
    ['#487ebb', '#4074ad', '#080973'],
    ['#03bcbc', '#02acad', '#26358b'],
    ['#04bd04', '#00ac0a', '#006019'],
    ['#a5683f', '#975732', '#582600'],
    ['#9898a2', '#888893', '#383848'],
    ['#ed4444', '#d53737', '#790016'],
    ['#f89522', '#db7b0d', '#8c3300'],
    ['#bcaf00', '#a99900', '#895f00'],
  ];
  const mix = (a, b, u) => a + (b - a) * u;
  const clamp = (x) => Math.min(Math.max(x, 0), 1);
  function ease(t) {
    const u = clamp(t);
    return u * u * (3 - 2 * u);
  }

  // 上り始めと終わりだけ加減速し、途中の各色は同じ時間だけ見せる。
  function zoomLevel(t) {
    const u = clamp((t - 0.78) / (duration - 1.56));
    const edge = 0.095;
    const v = Math.min(u, 1 - u);
    const step = (v < edge ? (v * v) / (2 * edge) : v - edge / 2) / (1 - edge);
    return palette.length * (u < 0.5 ? step : 1 - step);
  }

  function enable() {
    button.disabled = !icon.naturalWidth;
  }
  if (icon.complete) enable();
  else icon.addEventListener('load', enable, { once: true });
  button.addEventListener('click', play);

  function play(event) {
    if (dialog.open || document.getElementById('logo-animation')) return;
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
    const stage = Math.min(w / 1.12, h * 0.94, 740);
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
      const t = motion.matches ? 1 : Math.min(elapsed, duration - elapsed);
      const enter = ease(t / 0.68);
      const model = ease((t - 0.14) / 0.21);
      const tilt = ease((t - 0.36) / 0.68);
      dialog.style.backgroundColor = 'rgb(255 255 255 / ' + ease(t / 0.34) + ')';
      const side = mix(portrait.width, stage, enter);
      const x = mix(portrait.left + portrait.width / 2, w / 2, enter);
      const y = mix(portrait.top + portrait.height / 2, h / 2, enter);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(density, density);
      ctx.translate(x, y);
      ctx.scale(side, side);
      if (model > 0) {
        // 初めと終わりは原画の視点。ズーム中は下から見上げる。
        const camera = {
          center: mix(14.5 / 400, 0.035, tilt),
          eye: mix(-135 / 400, 0.6, tilt),
          distance: mix(980 / 400, 1.48, tilt),
        };
        const unit = mix(102 / 400, 0.215, tilt);
        // 頭上に無限に積んだときの収束点を固定し、1段分ずつ同じ倍率で接近する。
        const pole = mix(160 / 400 - (2 * 102) / 400 / (1 - ratio), -0.423, tilt);
        const level = motion.matches ? 0 : zoomLevel(elapsed);
        ctx.beginPath();
        const width = 1 + 0.12 * tilt;
        ctx.roundRect(-width / 2, -0.5, width, 1, 0.045 * tilt);
        ctx.clip();
        ctx.fillStyle = 'rgb(249 250 242 / ' + tilt + ')';
        ctx.fillRect(-width / 2, -0.5, width, 1);
        const upper = [];
        for (let i = Math.floor(level) - 1; ; i++) {
          const size = unit * ratio ** (i - level);
          if (size * side * density < 0.6) break;
          const bottom = pole + (2 * size) / (1 - ratio);
          const top = bottom - 2 * size;
          if (top >= Math.max(0.5, camera.eye)) continue;
          const colors = palette[(i + palette.length) % palette.length];
          // 視線より高い接地面では、足元を下の子の頭で隠す。
          if (top < camera.eye) upper.push({ colors, bottom, size });
          else character(colors, bottom, size, camera);
        }
        for (const { colors, bottom, size } of upper.reverse()) character(colors, bottom, size, camera);
      }
      if (model < 1) {
        ctx.globalAlpha = 1 - model;
        ctx.drawImage(icon, -0.5, -0.5, 1, 1);
      }
      ctx.restore();
      if (motion.matches) timer = setTimeout(stop, 1800);
      else frame = requestAnimationFrame(tick);
    }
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
    if (eye > bottom) face(side, [-0.5, 1], [0.5, 1], [0.5, 1, -0.5], [-0.5, 1, -0.5]);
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
