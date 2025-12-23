import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { FunctionCategory, FunctionItem, SelectedFunction } from '@/types';
import { AnimatedNumber } from './AnimatedNumber';
import { useTheme } from '@/hooks/useTheme';

interface FilterButtonsProps {
  selectedCategory: FunctionCategory | 'all';
  onSelect: (category: FunctionCategory | 'all') => void;
  functions?: FunctionItem[];
  selectedFunctions?: SelectedFunction[];
}

const FILTERS: Array<{ value: FunctionCategory | 'all'; label: string }> = [
  { value: 'all', label: 'Все категории' },
  { value: 'base', label: 'Базовый функционал' },
  { value: 'interface', label: 'Интерфейс' },
  { value: 'interiors', label: 'Интерьеры' },
  { value: 'equipment', label: 'Оборудование' },
  { value: 'addons', label: 'Допы' },
];

export function FilterButtons({ selectedCategory, onSelect, functions = [], selectedFunctions = [] }: FilterButtonsProps) {
  const { theme } = useTheme();
  const [clickedButton, setClickedButton] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Определяем мобилку
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Фиксация выбранной категории по центру экрана на мобилке
  useEffect(() => {
    if (isMobile && containerRef.current) {
      const activeButton = buttonRefs.current[selectedCategory];
      if (activeButton) {
        const container = containerRef.current;
        const containerRect = container.getBoundingClientRect();
        const buttonRect = activeButton.getBoundingClientRect();
        const containerWidth = containerRect.width;
        const buttonWidth = buttonRect.width;
        const buttonLeft = buttonRect.left - containerRect.left + container.scrollLeft;
        
        // Вычисляем позицию, чтобы кнопка была по центру контейнера
        const targetScroll = buttonLeft - (containerWidth / 2) + (buttonWidth / 2);
        
        container.scrollTo({
          left: Math.max(0, Math.min(targetScroll, container.scrollWidth - containerWidth)),
          behavior: 'smooth'
        });
      }
    }
  }, [selectedCategory, isMobile]);
  
  // Подсчитываем количество выбранных функций в каждой категории
  const getSelectedCountInCategory = (category: FunctionCategory | 'all'): number => {
    if (category === 'all') {
      return selectedFunctions.length;
    }
    const selectedFunctionIds = new Set(selectedFunctions.map(sf => sf.functionId));
    return functions.filter(f => f.category === category && selectedFunctionIds.has(f.id)).length;
  };

  const handleClick = (category: FunctionCategory | 'all') => {
    // Магнетизм только на мобилке
    if (isMobile) {
      setClickedButton(category);
      setTimeout(() => setClickedButton(null), 300);
    }
    onSelect(category);
  };
  
  return (
    <div 
      data-filter-buttons
      className="sticky pt-2 md:pt-0 relative"
      style={{
        top: `calc(64px + 4px + env(safe-area-inset-top))`, // Отступ 4px от header на мобилке, 20px на десктопе
        paddingBottom: '16px',
        paddingLeft: '0', // Убираем padding слева на мобилке, чтобы маска начиналась от края экрана
        paddingRight: '0', // Убираем padding справа на мобилке, чтобы маска начиналась от края экрана
        marginBottom: '24px', // Фиксированный отступ вместо mb-6
        overflow: 'visible',
        zIndex: 60, // Выше header (z-50), чтобы точки были поверх подложки
      }}
    >
      {/* Blur подложка для мобилки - такой же стиль как на ПК с затуханием сверху и снизу */}
      <div 
        className="absolute pointer-events-none block md:hidden"
        style={{
          top: '-24px',
          left: '-16px',
          right: '-16px',
          bottom: '-24px',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          // Плавное затухание сверху и снизу, как в header
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          zIndex: -1,
        }}
      />
      <div 
        ref={containerRef}
        className="flex flex-nowrap gap-2 md:flex-wrap md:gap-3 overflow-x-auto md:overflow-visible relative z-10 hide-scrollbar" 
        style={{ 
          overflowX: 'auto', // Горизонтальный скролл разрешен
          overflowY: 'hidden', // Блокируем вертикальный скролл
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-x', // Разрешаем только горизонтальный свайп
          paddingTop: '8px', 
          paddingBottom: '8px', // Добавляем padding снизу для предотвращения растягивания
          paddingLeft: isMobile ? '16px' : '0', // На мобилке добавляем padding слева для фиксации
          paddingRight: '0', // Убираем padding справа, чтобы элементы уходили за край
          // Градиентная маска для fade эффекта слева и справа на мобилке (по 5px с каждой стороны от края экрана)
          maskImage: isMobile ? 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.7) 4px, black 5px, black calc(100% - 5px), rgba(0,0,0,0.7) calc(100% - 4px), rgba(0,0,0,0.3) calc(100% - 2px), transparent 100%)' : undefined,
          WebkitMaskImage: isMobile ? 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.7) 4px, black 5px, black calc(100% - 5px), rgba(0,0,0,0.7) calc(100% - 4px), rgba(0,0,0,0.3) calc(100% - 2px), transparent 100%)' : undefined,
          // На ПК выравниваем элементы по одной линии
          alignItems: 'center',
          height: isMobile ? '60px' : undefined, // Фиксируем высоту на мобилке
        }}
      >
        {FILTERS.map((filter) => {
          const selectedCount = getSelectedCountInCategory(filter.value);
          const isActive = selectedCategory === filter.value;
          const isClicked = clickedButton === filter.value;
          
          // На ПК используем обычную кнопку, на мобилке - motion.button с анимацией
          const buttonProps = isMobile ? {
            whileTap: { 
              scale: 0.92,
              y: 0, // Убираем вертикальное движение
            },
            whileHover: {
              scale: 1.02,
              transition: { duration: 0.2 }
            },
            animate: {
              scale: isClicked ? 0.92 : (isActive ? 1.05 : 1),
              y: 0, // Убираем вертикальное движение
              x: isActive ? [0, -1.5, 1.5, -1, 1, 0] : 0, // Легкое покачивание для магнетизма только по горизонтали
            },
            transition: {
              type: "spring" as const,
              stiffness: isActive ? 400 : 500,
              damping: isActive ? 15 : 20,
              mass: isActive ? 0.3 : 0.4,
              ...(isActive ? {
                x: {
                  duration: 2,
                  repeat: Infinity,
                  repeatType: "reverse" as const,
                  ease: "easeInOut" as const,
                },
                scale: {
                  duration: 0.3,
                  ease: "easeOut" as const,
                }
              } : {})
            }
          } : {};

          const ButtonComponent = isMobile ? motion.button : 'button';
          
          return (
            <ButtonComponent
              key={filter.value}
              ref={(el: HTMLButtonElement | null) => {
                if (el) {
                  buttonRefs.current[filter.value] = el;
                }
              }}
              onClick={() => handleClick(filter.value)}
              className={`
                px-4 py-2 text-sm md:text-base font-medium whitespace-nowrap flex-shrink-0 relative
                  ${
                    isActive
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-black'
                      : 'bg-gray-100 dark:bg-[#0A0A0A] text-gray-700 dark:text-white hover:bg-gray-200 dark:hover:bg-[#111111]'
                  }
              `}
              style={{ 
                borderRadius: '12px',
                zIndex: 1,
                position: 'relative',
                paddingRight: selectedCount > 0 ? '40px' : undefined, // Увеличенный отступ для цифры на мобилке
                transition: isMobile ? undefined : 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)', // Стандартный transition на ПК
                // Убираем тень у всех кнопок категорий
                boxShadow: 'none',
                // На ПК выравниваем все кнопки по одной линии с одинаковой высотой
                ...(isMobile ? {} : {
                  display: 'flex',
                  alignItems: 'center',
                  height: '44px', // Фиксированная высота на ПК
                }),
              }}
              {...buttonProps}
            >
              {filter.label}
              {/* Индикатор квадрат с цифрой, если в категории есть выбранные функции */}
              {selectedCount > 0 && (
                <span
                  className="absolute flex items-center justify-center font-semibold text-xs category-badge"
                  style={{
                    top: '50%', // Центрирование по вертикали
                    transform: 'translateY(-50%)', // Центрирование по вертикали
                    right: '8px', // Отступ 8px от названия категории
                    width: '20px', // Фиксированная ширина для квадрата
                    height: '20px', // Фиксированная высота для квадрата
                    padding: '2px', // Равные отступы со всех сторон
                    backgroundColor: isMobile ? 'transparent' : (isActive ? '#FFF' : '#374151'),
                    color: isMobile 
                      ? (isActive 
                          ? (theme === 'dark' ? '#000' : '#FFF') // Черный для активных в темной теме, белый в светлой
                          : (theme === 'dark' ? '#9CA3AF' : '#374151')) // Светло-серый для неактивных в темной теме, темно-серый в светлой
                      : (isActive ? '#000' : '#FFF'),
                    lineHeight: '1',
                    zIndex: 200, // Очень высокий z-index, чтобы быть поверх всего
                    border: isMobile ? 'none' : (isActive ? '1px solid rgba(0, 0, 0, 0.1)' : 'none'),
                    boxShadow: isMobile ? 'none' : (isActive ? '0 0 0 1px rgba(0, 0, 0, 0.1)' : 'none'),
                    borderRadius: isMobile ? '4px' : '50%', // Квадрат с небольшим скруглением на мобилке
                    position: 'absolute',
                    boxSizing: 'border-box', // Чтобы padding учитывался в размерах
                  }}
                >
                  <AnimatedNumber value={selectedCount} direction="up" />
                </span>
              )}
            </ButtonComponent>
          );
        })}
      </div>
    </div>
  );
}
