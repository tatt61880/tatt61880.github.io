(function () {
  'use strict';

  const button = document.querySelector('.puzzle-character');
  const character = button.querySelector('svg');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let jump;

  function updateMotion() {
    button.disabled = reducedMotion.matches;
    button.ariaHidden = button.disabled ? 'true' : null;
    if (button.disabled) jump?.cancel();
  }

  updateMotion();
  reducedMotion.addEventListener('change', updateMotion);
  button.addEventListener('click', () => {
    if (reducedMotion.matches) return;
    jump?.cancel();

    // ゲーム本体の小ジャンプと同じ高さ・タイミングで跳ねる。
    const easing = 'cubic-bezier(0, 0.5, 1, 0.5)';
    jump = character.animate(
      [
        { offset: 0.2, transform: 'translateY(0)', easing },
        { offset: 0.5, transform: 'translateY(-25%)', easing },
        { offset: 0.8, transform: 'translateY(0)' },
      ],
      280,
    );
  });
})();
