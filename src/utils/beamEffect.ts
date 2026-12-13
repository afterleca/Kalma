/**
 * Triggers a physically calibrated click-origin contact ripple and a subtle
 * constant-speed specular sheen across clicked buttons without flashing harsh bars.
 */
export function triggerWhiteBeamOnElement(target: HTMLElement | null, event?: MouseEvent) {
  if (!target) return;

  // Respect prefers-reduced-motion
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const rect = target.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  // Avoid overlapping overlays on rapid clicks
  const existing = target.querySelector(':scope > .kalma-beam-overlay');
  if (existing) {
    existing.remove();
  }

  const computedStyle = window.getComputedStyle(target);
  const isStatic = computedStyle.position === 'static';
  const borderRadius = computedStyle.borderRadius || '0px';
  const isLightButton = target.classList.contains('btn-frosted-light');

  // Determine cursor origin inside the button (fallback to center for keyboard triggers)
  const hasPointerCoords =
    event && (event.clientX !== 0 || event.clientY !== 0);
  const originX = hasPointerCoords ? event!.clientX - rect.left : rect.width / 2;
  const originY = hasPointerCoords ? event!.clientY - rect.top : rect.height / 2;

  const overlay = document.createElement('span');
  overlay.className = `kalma-beam-overlay ${isLightButton ? 'kalma-beam-light' : 'kalma-beam-dark'}`;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.borderRadius = borderRadius;
  overlay.style.setProperty('--beam-dist', `${Math.round(rect.width + 96)}px`);
  overlay.style.setProperty('--ripple-x', `${Math.round(originX)}px`);
  overlay.style.setProperty('--ripple-y', `${Math.round(originY)}px`);
  overlay.style.setProperty('--ripple-size', `${Math.round(Math.max(rect.width, rect.height) * 1.45)}px`);

  const ripple = document.createElement('span');
  ripple.className = 'kalma-press-ripple';
  overlay.appendChild(ripple);

  const sweep = document.createElement('span');
  sweep.className = 'kalma-beam-sweep';
  overlay.appendChild(sweep);

  const cleanup = () => {
    overlay.remove();
  };

  sweep.addEventListener('animationend', cleanup, { once: true });

  window.requestAnimationFrame(() => {
    if (!target.isConnected) return;
    if (isStatic) {
      target.style.position = 'relative';
    }
    target.appendChild(overlay);
    window.setTimeout(cleanup, 520);
  });
}
