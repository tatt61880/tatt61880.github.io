(function () {
  'use strict';

  const logo = document.getElementById('logo');
  const layer = document.getElementById('logo-animation');
  const canvas = layer.querySelector('canvas');
  const link = document.getElementById('logo-link');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.QRCode) return;

  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t, start, end) {
    const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }

  let completed = 0;
  logo.disabled = false;
  logo.addEventListener('click', play);

  function play() {
    if (!layer.hidden) return;

    // トップページの隠しアニメーション（3種類 × 4色）を順に案内する。
    link.search = `?logo=${(completed % 12) + 1}`;
    const qr = new window.QRCode(3, window.QRErrorCorrectLevel.M);
    qr.addText(link.href);
    qr.make();

    const header = logo.closest('header').getBoundingClientRect();
    const icon = logo.getBoundingClientRect();
    const n = qr.getModuleCount();
    const room = window.innerHeight - header.height;
    // 外側の余白は4マス。下には同じ端末から開くためのリンクを置く。
    const unit = Math.min(12, Math.floor(Math.min(header.width, room - 48) / (n + 8)));
    if (unit < 1) return;
    const left = Math.round((header.width - n * unit) / 2);
    const top = Math.round(header.height + Math.min((room - 48 - n * unit) / 2, unit * 8));
    const bottom = top + (n + 4) * unit;
    const scale = Math.min(3, Math.ceil(window.devicePixelRatio));
    canvas.width = Math.ceil(header.width * scale);
    canvas.height = bottom * scale;
    canvas.style.width = `${canvas.width / scale}px`;
    canvas.style.height = `${bottom}px`;
    ctx.scale(scale, scale);
    ctx.translate(left, top);
    ctx.scale(unit, unit);
    const fromX = (icon.left - header.left + icon.width / 2 - left) / unit;
    const fromY = (icon.top - header.top + icon.height / 2 - top) / unit;

    const controller = new AbortController();
    const { signal } = controller;
    let frame;
    let timer;
    layer.addEventListener('click', stop, { signal });
    logo.addEventListener('click', stop, { signal });
    window.addEventListener('pagehide', stop, { signal });
    window.addEventListener('scroll', stop, { signal });
    window.addEventListener('resize', stop, { signal });
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          stop();
          logo.focus({ preventScroll: true });
        } else if (event.key === 'Tab' && (link.hidden || event.shiftKey)) {
          stop();
        }
      },
      { signal },
    );
    link.addEventListener('focus', () => clearTimeout(timer), { signal });
    window.addEventListener(
      'focusin',
      (event) => {
        if (event.target !== link && event.target !== logo) stop();
      },
      { signal },
    );

    function stop() {
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      layer.hidden = true;
      link.hidden = true;
    }

    layer.hidden = false;
    const start = performance.now();
    const ink = [16, 37, 84]; // #102554
    const assembled = 2800;
    const finish = assembled + 300;
    draw(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? finish : 0);

    function draw(t) {
      layer.style.opacity = ease(t, 0, 220);
      ctx.clearRect(-left / unit, -top / unit, header.width / unit, bottom / unit);

      if (t > 2100) {
        // 小さな位置合わせパターンを起点に、残りのマスを波紋状に広げる。
        ctx.fillStyle = `rgb(${ink.join(',')})`;
        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) {
            if (!qr.isDark(y, x)) continue;
            const distance = Math.hypot(x - (n - 7), y - (n - 7));
            const delay = 2100 + distance * 16;
            const size = ease(t, delay, delay + 160);
            ctx.fillRect(x + (1 - size) / 2, y + (1 - size) / 2, size, size);
          }
        }
      }

      // 波紋が広がりきったら、4つの目印をほかのマスと同じ濃紺にそろえる。
      const fade = ease(t, assembled, finish);
      const tint = (color) => `rgb(${color.map((value, i) => Math.round(mix(value, ink[i], fade))).join(',')})`;

      // ロゴから三隅へ。4個目も同じ大きさで右下に着地する。
      const near = 3.5;
      const far = n - near;
      const flight = ease(t, 0, 490);
      mark(mix(fromX, near, flight), mix(fromY, near, flight), mix(icon.width / (9 * unit), 1, flight), 7, tint([0, 0, 255]));
      jump(430, far, near, tint([98, 66, 186]));
      jump(630, near, far, tint([0, 116, 99]));
      jump(880, far, far, tint([196, 66, 31]), true);

      if (t < finish) {
        frame = requestAnimationFrame((now) => draw(now - start));
      } else {
        completed++;
        link.style.top = `${bottom - header.height + 8}px`;
        link.hidden = false;
        timer = setTimeout(stop, 4000);
      }

      function jump(startTime, x, y, color, fourth = false) {
        if (t <= startTime) return;
        const f = ease(t, startTime, startTime + 490);
        const arc = Math.sin(Math.PI * f);
        const bounce = Math.sin(Math.PI * ease(t, startTime + 490, startTime + 640));
        const shift = fourth ? ease(t, 1850, 2110) : 0;
        const wobble = fourth ? Math.sin(4 * Math.PI * ease(t, 1480, 1850)) * 0.19 : 0;
        const cx = mix(near, x, f) + (y === far ? 3 * arc : 0) - 3 * shift;
        const cy = mix(near, y, f) - 4 * arc - bounce - 3 * shift - Math.sin(Math.PI * shift);
        mark(cx, cy, ease(f, 0, 0.24), 7 - 2 * shift, color, arc * 0.28 + wobble);
      }
    }

    // 位置検出パターンは7・5・3マス、位置合わせパターンは5・3・1マスの同心正方形。
    function mark(x, y, zoom, side, color, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(zoom, zoom);
      for (let i = 0; i < 3; i++) {
        const size = side - 2 * i;
        ctx.fillStyle = i === 1 ? 'white' : color;
        ctx.fillRect(-size / 2, -size / 2, size, size);
      }
      ctx.restore();
    }
  }
})();
