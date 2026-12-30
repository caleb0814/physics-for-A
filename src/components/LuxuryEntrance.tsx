import React, { useEffect, useRef, useState } from 'react';

interface LuxuryEntranceCurtainProps {
  onComplete: () => void;
}

/**
 * Parisian Maison silk-veil & golden particle curtain reveal (~1.75s, click to skip).
 */
export const LuxuryEntranceCurtain: React.FC<LuxuryEntranceCurtainProps> = ({
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setExiting(true), 1450);
    const t2 = window.setTimeout(() => onComplete(), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // Champagne-gold, terracotta, and warm sand fine dust motes
    const palette = ['rgba(217, 83, 30, ', 'rgba(184, 139, 59, ', 'rgba(140, 125, 105, '];
    const count = 88;
    const particles = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 40 + Math.random() * Math.max(w, h) * 0.42;
      return {
        x: w / 2 + Math.cos(angle) * dist,
        y: h / 2 + Math.sin(angle) * dist * 0.6,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.25 - Math.random() * 0.55,
        r: 1.0 + Math.random() * 2.1,
        color: palette[i % palette.length],
        alpha: 0.16 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      raf = window.requestAnimationFrame(draw);
      const t = (now - start) / 1000;

      ctx.clearRect(0, 0, w, h);

      // Soft warm radial studio vignette
      const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
      grad.addColorStop(0, 'rgba(255, 253, 249, 0.92)');
      grad.addColorStop(0.6, 'rgba(250, 248, 244, 0.96)');
      grad.addColorStop(1, 'rgba(239, 233, 222, 1)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle expanding concentric brass astrolabe rings
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const ringProgress = Math.min(1, t / 1.3);
      const easeOut = 1 - Math.pow(1 - ringProgress, 3);
      ctx.strokeStyle = `rgba(184, 139, 59, ${0.18 * (1 - Math.max(0, t - 1.2))})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 120 + easeOut * 110, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(217, 83, 30, ${0.14 * (1 - Math.max(0, t - 1.2))})`;
      ctx.beginPath();
      ctx.arc(0, 0, 165 + easeOut * 135, -0.4, Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();

      // Drift particles gently upward with subtle sinusoidal silk sway
      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 1.4 + p.phase) * 0.25;
        p.y += p.vy;
        const twinkle = 0.65 + 0.35 * Math.sin(t * 2.8 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
    };
    raf = window.requestAnimationFrame(draw);

    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div
      onClick={() => {
        setExiting(true);
        window.setTimeout(onComplete, 420);
      }}
      className={`fixed inset-0 z-[100] flex items-center justify-center cursor-pointer transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'opacity-0 -translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      <div className="relative z-10 flex flex-col items-center text-center px-6 select-none">
        <p className="text-[10px] uppercase tracking-[0.34em] text-[#D9531E] font-semibold animate-maison-fade">
          Maison de Physique · Paris
        </p>

        <h1 className="mt-4 font-editorial text-4xl sm:text-6xl font-semibold text-[#1C1917] animate-maison-wordmark">
          ATELIER PHYSIQUE
        </h1>

        <div className="mt-5 h-[1.5px] w-40 bg-[#D9531E] animate-maison-rule" />

        <p
          className="mt-4 text-[11px] uppercase tracking-[0.26em] text-[#6B6359] animate-maison-up"
          style={{ animationDelay: '320ms' }}
        >
          Edexcel IAL · AS Level Exhibition
        </p>
      </div>
    </div>
  );
};

/**
 * Whisper-subtle interactive champagne-gold silk dust canvas behind the Intro screen.
 * Reacts smoothly to cursor movement without distracting from typography.
 */
export const AmbientLuxuryParticles: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const mouse = { x: -9999, y: -9999 };
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener('mousemove', onMove);

    const motes = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.12 - Math.random() * 0.22,
      r: 0.9 + Math.random() * 1.6,
      isAccent: i % 5 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      raf = window.requestAnimationFrame(loop);
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      for (const m of motes) {
        // Gentle cursor parallax repulsion
        const dx = m.x - mouse.x;
        const dy = m.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 130 && dist > 1) {
          const push = ((130 - dist) / 130) * 0.45;
          m.x += (dx / dist) * push;
          m.y += (dy / dist) * push;
        }

        m.x += m.vx + Math.sin(t * 0.8 + m.phase) * 0.14;
        m.y += m.vy;

        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;

        const alpha = (0.16 + 0.14 * Math.sin(t * 1.6 + m.phase)).toFixed(3);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.isAccent
          ? `rgba(217, 83, 30, ${alpha})`
          : `rgba(184, 139, 59, ${alpha})`;
        ctx.fill();
      }
    };
    raf = window.requestAnimationFrame(loop);

    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 w-full h-full"
    />
  );
};
