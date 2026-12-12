import React, { useEffect, useRef } from 'react';

/**
 * Animated architectural drafting grid & tension-thread loom canvas.
 * Brings the existing 32px technical grid to life without generic glowing blobs.
 */
export const KineticBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const pointer = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      active: false,
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const scrollY = window.scrollY || 0;

      // Smooth pointer interpolation
      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.12;
        pointer.y += (pointer.targetY - pointer.y) * 0.12;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Animated 32px Architectural Grid (subtle continuous loom drift + scroll parallax)
      const cell = 32;
      const driftX = (elapsed * 4) % cell;
      const driftY = ((elapsed * 6) + scrollY * 0.18) % cell;

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)';
      ctx.beginPath();

      for (let x = -cell + driftX; x < width + cell; x += cell) {
        const px = Math.round(x) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }

      for (let y = -cell + driftY; y < height + cell; y += cell) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();

      // 2. Major 128px Registration Crosshairs (subtle + localized proximity illumination)
      const major = cell * 4;
      const majorDriftX = (elapsed * 4) % major;
      const majorDriftY = ((elapsed * 6) + scrollY * 0.18) % major;

      for (let x = -major + majorDriftX; x < width + major; x += major) {
        for (let y = -major + majorDriftY; y < height + major; y += major) {
          let alpha = 0.085;
          let isNear = false;

          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 190) {
              const factor = 1 - dist / 190;
              alpha += factor * 0.24;
              isNear = factor > 0.35;
            }
          }

          ctx.strokeStyle = isNear
            ? `rgba(116, 198, 157, ${alpha.toFixed(3)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x - 3.5, y);
          ctx.lineTo(x + 3.5, y);
          ctx.moveTo(x, y - 3.5);
          ctx.lineTo(x, y + 3.5);
          ctx.stroke();
        }
      }

      // 3. Undulating Garment-Pattern Tension Threads (Architectural Loom Lines)
      const threads = [
        { base: 0.22, amp: 24, freq: 0.0024, speed: 0.35, color: 'rgba(255, 255, 255, 0.045)' },
        { base: 0.41, amp: 30, freq: 0.0019, speed: -0.26, color: 'rgba(64, 145, 108, 0.14)' },
        { base: 0.58, amp: 20, freq: 0.0028, speed: 0.22, color: 'rgba(255, 255, 255, 0.038)' },
        { base: 0.78, amp: 26, freq: 0.0021, speed: -0.31, color: 'rgba(255, 255, 255, 0.032)' },
      ];

      const parallaxShift = (scrollY * 0.06) % height;

      threads.forEach((t, idx) => {
        ctx.strokeStyle = t.color;
        ctx.lineWidth = idx === 1 ? 1.15 : 0.85;
        ctx.beginPath();

        const baseY = ((t.base * height - parallaxShift * (0.4 + idx * 0.15)) % height + height) % height;
        const step = 28;

        for (let x = 0; x <= width + step; x += step) {
          const wave =
            Math.sin(x * t.freq + elapsed * t.speed + idx * 1.4) * t.amp +
            Math.cos(x * (t.freq * 0.55) - elapsed * (t.speed * 0.7)) * (t.amp * 0.45);

          let cursorPull = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = baseY + wave - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 200) {
              const influence = Math.pow(1 - dist / 200, 2);
              cursorPull = (dy > 0 ? 1 : -1) * influence * 14;
            }
          }

          const py = baseY + wave + cursorPull;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      });

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    animationFrameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full h-full" />
      {/* Micro-weave fabric grain overlay */}
      <div className="absolute inset-0 kalma-weave-grain opacity-[0.035]" />
    </div>
  );
};
