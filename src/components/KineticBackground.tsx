import React, { useEffect, useRef } from 'react';

/**
 * Lightweight animated architectural drafting background:
 * - GPU-composited CSS grid drift via transform: translate3d (zero CPU paint cost)
 * - 1x DPR canvas drawing 3 calm garment-tension curves (~30fps, cached scrollY & strict layer containment)
 */
export const KineticBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let lastDraw = 0;
    let cachedScrollY = window.scrollY || 0;
    let lastScrollTime = 0;
    let pointerNormX = 0.5;
    let pointerNormY = 0.5;
    let targetNormX = 0.5;
    let targetNormY = 0.5;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (width > 0 && height > 0) {
        targetNormX = e.clientX / width;
        targetNormY = e.clientY / height;
      }
    };

    const handleScroll = () => {
      cachedScrollY = window.scrollY || 0;
      lastScrollTime = performance.now();
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    const startTime = performance.now();

    const draw = (now: number) => {
      animationFrameId = 0;

      if (document.hidden) {
        return;
      }

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(draw);
      }

      // Yield canvas redraw briefly during active scroll bursts so scroll stays 100% silky
      if (
        !prefersReducedMotion &&
        (now - lastDraw < 34 || now - lastScrollTime < 90)
      ) {
        return;
      }
      lastDraw = now;

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const scrollShift = cachedScrollY * 0.04;

      pointerNormX += (targetNormX - pointerNormX) * 0.06;
      pointerNormY += (targetNormY - pointerNormY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const curves = [
        { yRatio: 0.24, amp: 22, speed: 0.34, color: 'rgba(255, 255, 255, 0.04)' },
        { yRatio: 0.52, amp: 28, speed: -0.24, color: 'rgba(64, 145, 108, 0.14)' },
        { yRatio: 0.78, amp: 20, speed: 0.28, color: 'rgba(255, 255, 255, 0.032)' },
      ];

      const pointerPullY = (pointerNormY - 0.5) * 36;
      const pointerShiftX = (pointerNormX - 0.5) * 1.1;
      const step = Math.max(48, Math.round(width / 22));

      for (let c = 0; c < curves.length; c++) {
        const curve = curves[c];
        const baseY =
          ((curve.yRatio * height - (scrollShift * (0.5 + c * 0.25)) % height) + height) %
          height;

        ctx.strokeStyle = curve.color;
        ctx.lineWidth = c === 1 ? 1.1 : 0.85;
        ctx.beginPath();

        for (let x = 0; x <= width + step; x += step) {
          const wave =
            Math.sin(x * 0.0022 + elapsed * curve.speed + c * 1.6 + pointerShiftX) * curve.amp +
            Math.cos(x * 0.0012 - elapsed * curve.speed * 0.65) * (curve.amp * 0.4);
          const py = baseY + wave + pointerPullY * (c === 1 ? 0.8 : 0.35);

          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && animationFrameId === 0) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    animationFrameId = requestAnimationFrame(draw);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {/* Subtle deep obsidian & emerald ambient light pools for smoked-glass refraction */}
      <div
        className="absolute -top-32 left-1/4 w-[620px] h-[420px] rounded-full opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(64, 145, 108, 0.16) 0%, rgba(16, 42, 31, 0.05) 48%, transparent 72%)',
        }}
      />
      <div
        className="absolute top-1/2 -right-32 w-[540px] h-[540px] rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 255, 255, 0.07) 0%, rgba(116, 198, 157, 0.06) 40%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-32 left-10 w-[520px] h-[420px] rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(45, 106, 79, 0.15) 0%, transparent 72%)',
        }}
      />
      {/* GPU-composited drifting 32px architectural grid (translate3d over oversized bounds) */}
      <div className="absolute -inset-8 kalma-kinetic-grid" />
      {/* Lightweight tension threads canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />
      {/* Subtle weave grain */}
      <div className="absolute inset-0 kalma-weave-grain opacity-[0.025]" />
    </div>
  );
};
