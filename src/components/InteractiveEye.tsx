import { useEffect, useRef } from 'react';

interface InteractiveEyeProps {
  size?: number;
}

export function InteractiveEye({ size = 120 }: InteractiveEyeProps) {
  const eyeRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<HTMLDivElement>(null);
  const targetPositionRef = useRef({ x: 0, y: 0 });
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    const updatePupil = () => {
      if (!pupilRef.current) return;

      // Обновляем позицию напрямую через DOM
      pupilRef.current.style.transform = `translate(${targetPositionRef.current.x}px, ${targetPositionRef.current.y}px)`;
      
      // Продолжаем обновление на следующем кадре
      rafIdRef.current = requestAnimationFrame(updatePupil);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!eyeRef.current) return;

      // Вычисляем целевую позицию зрачка
      const eyeRect = eyeRef.current.getBoundingClientRect();
      const eyeCenterX = eyeRect.left + eyeRect.width / 2;
      const eyeCenterY = eyeRect.top + eyeRect.height / 2;

      // Вычисляем расстояние от центра глаза до курсора
      const deltaX = e.clientX - eyeCenterX;
      const deltaY = e.clientY - eyeCenterY;

      // Ограничиваем движение зрачка радиусом глаза
      const maxDistance = size * 0.25;
      const distance = Math.min(Math.sqrt(deltaX * deltaX + deltaY * deltaY), maxDistance);
      const angle = Math.atan2(deltaY, deltaX);

      // Сохраняем целевую позицию
      targetPositionRef.current = {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      };

      // Обновляем сразу, без ожидания следующего кадра
      if (pupilRef.current) {
        pupilRef.current.style.transform = `translate(${targetPositionRef.current.x}px, ${targetPositionRef.current.y}px)`;
      }
    };

    // Запускаем постоянное обновление через requestAnimationFrame
    rafIdRef.current = requestAnimationFrame(updatePupil);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [size]);

  return (
    <div
      ref={eyeRef}
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Белок глаза */}
      <div
        className="absolute border-2 border-gray-300 dark:border-[#1A1A1A] bg-white dark:bg-[#0A0A0A]"
        style={{
          width: size,
          height: size,
          borderRadius: `${size * 0.5}px`, // Более скругленные углы
          transition: 'all 0.1s ease-out',
        }}
      />
      
      {/* Зрачок */}
      <div
        ref={pupilRef}
        className="absolute rounded-full bg-black dark:bg-white"
        style={{
          width: size * 0.28,
          height: size * 0.28,
          borderRadius: '50%',
          transform: 'translate(0px, 0px)', // Начальная позиция
          willChange: 'transform', // Оптимизация для производительности
          transition: 'none !important', // Явно отключаем все transitions
          WebkitTransition: 'none !important',
          MozTransition: 'none !important',
          OTransition: 'none !important',
        }}
      />
    </div>
  );
}

