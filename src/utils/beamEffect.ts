/**
 * Triggers a crisp, single-pass white optical beam sweep across any clicked button
 * without interfering with layout, fixed/sticky positioning, or pseudo-elements.
 */
export function triggerWhiteBeamOnElement(target: HTMLElement | null) {
  if (!target) return;

  // Respect prefers-reduced-motion
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const rect = target.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  // Avoid triggering multiple overlapping beams inside the same exact click
  const existing = target.querySelector(':scope > .kalma-beam-overlay');
  if (existing) {
    existing.remove();
  }

  const computedStyle = window.getComputedStyle(target);
  if (computedStyle.position === 'static') {
    target.style.position = 'relative';
  }

  const overlay = document.createElement('span');
  overlay.className = 'kalma-beam-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.borderRadius = computedStyle.borderRadius || '0px';

  const sweep = document.createElement('span');
  sweep.className = 'kalma-beam-sweep';
  overlay.appendChild(sweep);

  target.appendChild(overlay);

  const cleanup = () => {
    overlay.remove();
  };

  sweep.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 650);
}
