import { useState, useEffect, useRef } from 'react';

const GLOW_SIZE = 72;
const RING_SIZE = 38;

interface Spark {
  id: number;
  x: number;
  y: number;
  angle: number;
  dist: number;
  life: number;
  maxLife: number;
}

export function FuturisticCursor() {
  const [pos, setPos] = useState({ x: -200, y: -200 });
  const [visible, setVisible] = useState(false);
  const [isPointer, setIsPointer] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const rafRef = useRef<number>(0);
  const targetRef = useRef({ x: -200, y: -200 });
  const currentRef = useRef({ x: -200, y: -200 });
  const sparkIdRef = useRef(0);
  const lastEmitRef = useRef(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX, y: e.clientY };
      if (!visible) setVisible(true);
      const target = e.target as HTMLElement;
      setIsPointer(
        target?.closest('a, button, [role="button"], [data-clickable]') != null ||
          getComputedStyle(target).cursor === 'pointer'
      );
    };
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    const animate = () => {
      const tx = targetRef.current.x;
      const ty = targetRef.current.y;
      const cur = currentRef.current;
      cur.x += (tx - cur.x) * 0.2;
      cur.y += (ty - cur.y) * 0.2;
      setPos({ x: cur.x, y: cur.y });

      // Периодически добавляем искры вокруг курсора
      const now = Date.now();
      if (visible && now - lastEmitRef.current > 120) {
        lastEmitRef.current = now;
        const angle = Math.random() * Math.PI * 2;
        setSparks((prev) => [
          ...prev.slice(-12),
          {
            id: sparkIdRef.current++,
            x: cur.x,
            y: cur.y,
            angle,
            dist: 0,
            life: 1,
            maxLife: 1,
          },
        ]);
      }

      // Анимация искр: разлетаются и затухают
      setSparks((prev) =>
        prev
          .map((s) => ({
            ...s,
            dist: s.dist + 2.8,
            life: s.life - 0.022,
          }))
          .filter((s) => s.life > 0)
      );

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      cancelAnimationFrame(rafRef.current);
    };
  }, [visible]);

  const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return null;

  return (
    <>
      {/* Свечение и кольцо вокруг курсора (системный курсор остаётся) */}
      <div
        className="fixed pointer-events-none z-[9999]"
        style={{
          left: pos.x,
          top: pos.y,
          transform: 'translate(-50%, -50%)',
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
        aria-hidden
      >
        {/* Внешнее свечение */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: GLOW_SIZE,
            height: GLOW_SIZE,
            marginLeft: -GLOW_SIZE / 2,
            marginTop: -GLOW_SIZE / 2,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(100, 180, 255, ${isPointer ? 0.4 : 0.25}) 0%, rgba(80, 150, 255, 0.1) 45%, transparent 70%)`,
            filter: 'blur(10px)',
          }}
        />
        {/* Тонкое кольцо */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: RING_SIZE,
            height: RING_SIZE,
            marginLeft: -RING_SIZE / 2,
            marginTop: -RING_SIZE / 2,
            borderRadius: '50%',
            border: `1px solid rgba(150, 210, 255, ${isPointer ? 0.6 : 0.35})`,
            boxShadow: `0 0 16px rgba(100, 180, 255, 0.35)`,
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            transform: isPointer ? 'scale(1.2)' : 'scale(1)',
          }}
        />
      </div>

      {/* Вылетающие искры */}
      {sparks.map((s) => {
        const x = s.x + Math.cos(s.angle) * s.dist;
        const y = s.y + Math.sin(s.angle) * s.dist;
        const opacity = s.life;
        return (
          <div
            key={s.id}
            className="fixed pointer-events-none z-[9998]"
            style={{
              left: x,
              top: y,
              width: 4,
              height: 4,
              marginLeft: -2,
              marginTop: -2,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(255,240,200,${opacity}) 0%, rgba(180,220,255,${opacity * 0.6}) 50%, transparent 100%)`,
              boxShadow: `0 0 6px rgba(200,230,255,${opacity * 0.8})`,
              transform: 'translate(-50%, -50%)',
            }}
            aria-hidden
          />
        );
      })}
    </>
  );
}
