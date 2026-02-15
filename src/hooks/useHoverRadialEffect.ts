import { useRef, useState, useCallback, useEffect } from 'react';

interface UseHoverRadialEffectReturn {
  buttonRef: React.RefObject<HTMLButtonElement>;
  handleMouseEnter: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  handleMouseLeave: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  handleMouseMove: (e: React.MouseEvent<HTMLButtonElement>) => void;
  getButtonStyle: () => React.CSSProperties;
}

/**
 * Хук для создания радиального эффекта свечения при наведении на кнопку
 * @param enabled - включен ли эффект
 */
export function useHoverRadialEffect(enabled: boolean = true): UseHoverRadialEffectReturn {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseEnter = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (enabled) {
      setIsHovered(true);
    }
  }, [enabled]);

  const handleMouseLeave = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (enabled) {
      setIsHovered(false);
    }
  }, [enabled]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (enabled && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setMousePosition({ x, y });
    }
  }, [enabled]);

  // Предотвращаем прокрутку при наведении на кнопку
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    const preventScroll = (e: WheelEvent | TouchEvent) => {
      if (isHovered) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const preventDefault = (e: Event) => {
      if (isHovered) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    if (isHovered) {
      button.addEventListener('wheel', preventScroll, { passive: false });
      button.addEventListener('touchmove', preventScroll, { passive: false });
      button.addEventListener('scroll', preventDefault, { passive: false });
    }

    return () => {
      button.removeEventListener('wheel', preventScroll);
      button.removeEventListener('touchmove', preventScroll);
      button.removeEventListener('scroll', preventDefault);
    };
  }, [isHovered]);

  const getButtonStyle = useCallback((): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      backgroundColor: '#000000',
      position: 'relative',
    };

    if (!enabled || !isHovered) {
      return baseStyle;
    }

    // Радиальный градиент с белым 30% прозрачности, следующий за курсором
    // Используем multiple backgrounds: черный фон + белый радиальный градиент поверх
    const radialGradient = `radial-gradient(circle 150px at ${mousePosition.x}px ${mousePosition.y}px, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.15) 40%, transparent 70%)`;
    
    return {
      ...baseStyle,
      // Не используем background, только backgroundColor и backgroundImage отдельно
      backgroundColor: '#000000',
      backgroundImage: radialGradient,
      backgroundBlendMode: 'normal',
      boxShadow: '0 0 15px rgba(0, 0, 0, 0.3), 0 0 30px rgba(0, 0, 0, 0.2)',
      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      overscrollBehavior: 'none',
      touchAction: 'none',
    };
  }, [enabled, isHovered, mousePosition]);

  return {
    buttonRef,
    handleMouseEnter,
    handleMouseLeave,
    handleMouseMove,
    getButtonStyle,
  };
}
