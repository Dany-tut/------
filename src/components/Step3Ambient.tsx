import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
  twinklePhase: number;
  twinkleSpeed: number;
  isSpark?: boolean;
  life: number;
  maxLife: number;
}

const STAR_COUNT = 80;
const FLOAT_COUNT = 25;
const SPARK_CHANCE = 0.002;
const SPARK_LIFE = 0.8;

export function Step3Ambient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let stars: Array<{ x: number; y: number; r: number; phase: number; speed: number }> = [];
    let floatParticles: Particle[] = [];
    let sparks: Particle[] = [];

    const setSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      if (stars.length === 0) {
        for (let i = 0; i < STAR_COUNT; i++) {
          stars.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.5 + Math.random() * 1.2,
            phase: Math.random() * Math.PI * 2,
            speed: 0.3 + Math.random() * 1.2,
          });
        }
      } else {
        stars = stars.map((s) => ({
          ...s,
          x: Math.min(s.x, w),
          y: Math.min(s.y, h),
        }));
      }

      if (floatParticles.length === 0) {
        for (let i = 0; i < FLOAT_COUNT; i++) {
          floatParticles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 6,
            radius: 1 + Math.random() * 2,
            opacity: 0.15 + Math.random() * 0.25,
            twinklePhase: Math.random() * Math.PI * 2,
            twinkleSpeed: 0.5 + Math.random() * 1.5,
            life: 1,
            maxLife: 1,
          });
        }
      }
    };

    setSize();
    window.addEventListener('resize', setSize);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      const time = performance.now() * 0.001;

      // Stars (twinkle)
      stars.forEach((s) => {
        const twinkle = 0.4 + 0.6 * (Math.sin(time * s.speed + s.phase) * 0.5 + 0.5);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.15 * twinkle})`;
        ctx.fill();
      });

      // Floating particles (slow drift, soft glow)
      floatParticles.forEach((p) => {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        if (p.x < -10 || p.x > w + 10) p.vx *= -1;
        if (p.y < -10 || p.y > h + 10) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h, p.y));

        const glow = 0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
        const opacity = p.opacity * glow;
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 6);
        gradient.addColorStop(0, `rgba(180, 220, 255, ${opacity})`);
        gradient.addColorStop(0.4, `rgba(120, 180, 255, ${opacity * 0.4})`);
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 8, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      });

      // Sparks (short-lived, bright)
      if (Math.random() < SPARK_CHANCE) {
        sparks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          radius: 1.5,
          opacity: 1,
          twinklePhase: 0,
          twinkleSpeed: 0,
          isSpark: true,
          life: 1,
          maxLife: 1,
        });
      }
      sparks = sparks.filter((s) => {
        s.x += s.vx * 0.016;
        s.y += s.vy * 0.016;
        s.life -= 0.016 / SPARK_LIFE;
        if (s.life <= 0) return false;
        const alpha = s.life * s.opacity;
        const gradient = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 20);
        gradient.addColorStop(0, `rgba(255, 240, 200, ${alpha})`);
        gradient.addColorStop(0.3, `rgba(255, 200, 100, ${alpha * 0.5})`);
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.arc(s.x, s.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        return true;
      });

      animationId = requestAnimationFrame(draw);
    };

    if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw();
    }

    return () => {
      window.removeEventListener('resize', setSize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden
    />
  );
}
