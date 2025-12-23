import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AnimatedNumberProps {
  value: number | string;
  direction?: 'up' | 'down';
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Компонент для анимации чисел с эффектом размытия и масштабирования
 * Анимирует только те цифры, которые действительно изменились
 */
export function AnimatedNumber({ value, direction = 'up', className = '', style }: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(String(value));
  const [prevValue, setPrevValue] = useState(String(value));
  const [animationDirection, setAnimationDirection] = useState<'up' | 'down'>(direction);
  const prevValueRef = useRef(String(value));
  const [changedDigitPositions, setChangedDigitPositions] = useState<Set<number>>(new Set());
  const [prevChars, setPrevChars] = useState<string[]>(String(value).split(''));

  useEffect(() => {
    const newValue = String(value);
    const oldValue = prevValueRef.current;

    if (newValue !== oldValue) {
      // Определяем направление анимации
      const numValue = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^\d]/g, '')) || 0;
      const numPrev = parseFloat(oldValue.replace(/[^\d]/g, '')) || 0;
      
      if (numValue > numPrev) {
        setAnimationDirection('up');
      } else if (numValue < numPrev) {
        setAnimationDirection('down');
      }

      // Извлекаем только цифры из обоих значений
      const newChars = newValue.split('');
      const oldChars = oldValue.split('');
      
      // Находим позиции всех цифр в новой строке
      const newDigitPositions: number[] = [];
      newChars.forEach((char, index) => {
        if (/\d/.test(char)) {
          newDigitPositions.push(index);
        }
      });
      
      // Находим позиции всех цифр в старой строке
      const oldDigitPositions: number[] = [];
      oldChars.forEach((char, index) => {
        if (/\d/.test(char)) {
          oldDigitPositions.push(index);
        }
      });
      
      // Извлекаем только цифры (без форматирования)
      const newDigits = newChars.filter(c => /\d/.test(c));
      const oldDigits = oldChars.filter(c => /\d/.test(c));
      
      // Сравниваем цифры справа налево (как в числах)
      const changed = new Set<number>();
      const maxDigits = Math.max(newDigits.length, oldDigits.length);
      
      for (let i = 0; i < maxDigits; i++) {
        // Индексы справа налево
        const newDigitIndex = newDigits.length - 1 - i;
        const oldDigitIndex = oldDigits.length - 1 - i;
        
        const newDigit = newDigitIndex >= 0 ? newDigits[newDigitIndex] : null;
        const oldDigit = oldDigitIndex >= 0 ? oldDigits[oldDigitIndex] : null;
        
        // Если цифра изменилась
        if (newDigit !== oldDigit) {
          // Находим позицию этой цифры в новой строке
          if (newDigitIndex >= 0 && newDigitIndex < newDigitPositions.length) {
            const stringPosition = newDigitPositions[newDigitIndex];
            changed.add(stringPosition);
          }
        }
      }

      setPrevChars(oldChars);
      setChangedDigitPositions(changed);
      setPrevValue(oldValue);
      setDisplayValue(newValue);
      prevValueRef.current = newValue;

      // Сбрасываем changedDigitPositions после анимации
      setTimeout(() => {
        setChangedDigitPositions(new Set());
      }, 200);
    }
  }, [value]);

  // Разбиваем строку на символы
  const chars = displayValue.split('');

  return (
    <span 
      className={`inline-flex items-baseline relative overflow-visible ${className}`} 
      style={{
        perspective: '1000px',
        ...style,
      }}
    >
      {chars.map((char, index) => {
        const isDigit = /\d/.test(char);
        const isChanged = changedDigitPositions.has(index);
        const prevChar = prevChars[index];
        
        // Если это цифра, которая изменилась - анимируем её
        if (isDigit && isChanged) {
          return (
            <span key={`${index}-${char}-${displayValue}`} style={{ display: 'inline-block', lineHeight: 1, position: 'relative' }}>
              <AnimatePresence mode="wait" initial={false}>
                {/* Старое значение - уходит */}
                {prevChar && prevChar !== char && (
                  <motion.span
                    key={`prev-${index}-${prevChar}`}
                    initial={{
                      z: 0,
                      scale: 1,
                      opacity: 1,
                    }}
                    exit={{
                      z: animationDirection === 'up' ? -100 : 100,
                      scale: animationDirection === 'up' ? 2.0 : 0.3,
                      opacity: 0,
                    }}
                    transition={{
                      duration: 0.20,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    style={{
                      display: 'inline-block',
                      lineHeight: 1,
                      transformStyle: 'preserve-3d',
                      position: 'absolute',
                      filter: 'brightness(1.3)',
                    }}
                    className="animated-digit-blur-out"
                  >
                    {prevChar}
                  </motion.span>
                )}
                
                {/* Новое значение - появляется */}
                <motion.span
                  key={`new-${index}-${char}`}
                  initial={{
                    y: -20,
                    scale: 0,
                    opacity: 0,
                    z: 0,
                  }}
                  animate={{
                    y: 0,
                    scale: 1,
                    opacity: 1,
                    z: 0,
                  }}
                  transition={{
                    duration: 0.20,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  style={{
                    display: 'inline-block',
                    lineHeight: 1,
                    transformStyle: 'preserve-3d',
                    filter: 'brightness(1.3)',
                  }}
                  className="animated-digit-blur-in"
                >
                  {char}
                </motion.span>
              </AnimatePresence>
            </span>
          );
        }
        
        // Для неизмененных символов просто отображаем их
        return (
          <span key={`${index}-${char}`} style={{ display: 'inline-block', lineHeight: 1 }}>
            {char}
          </span>
        );
      })}
    </span>
  );
}
