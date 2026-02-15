import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { FunctionCategory, FunctionItem, SelectedFunction, AddonGroup } from '@/types';
import { AnimatedNumber } from './AnimatedNumber';
import { useTheme } from '@/hooks/useTheme';
import { playChipPopSound } from '@/utils/sounds';

const ADDON_GROUP_LABELS: Record<AddonGroup | 'all', string> = {
  all: 'Все',
  extra: 'Доп функционал',
  interior: 'Интерьеры',
  environment: 'Экстерьеры',
};

const CHIP_STAGGER_DELAY = 0.06;
const CHIP_POP_SOUND_DELAY_MS = 70;

function AddonChip({
  group,
  index,
  selectedAddonGroup,
  onSelect,
  label,
}: {
  group: AddonGroup | 'all';
  index: number;
  selectedAddonGroup: AddonGroup | 'all';
  onSelect: (g: AddonGroup | 'all') => void;
  label: string;
}) {
  const { theme } = useTheme();
  const hasPlayedSound = useRef(false);
  const isDark = theme === 'dark';
  useEffect(() => {
    const t = setTimeout(() => {
      if (!hasPlayedSound.current) {
        hasPlayedSound.current = true;
        playChipPopSound();
      }
    }, index * CHIP_POP_SOUND_DELAY_MS);
    return () => clearTimeout(t);
  }, [index]);

  const isActive = selectedAddonGroup === group;
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(group)}
      initial={{ opacity: 0, x: -20, scale: 0.85 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 24,
        delay: index * CHIP_STAGGER_DELAY,
      }}
      className={`
        flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap
        ${isActive
          ? 'bg-gray-900 dark:bg-white text-white dark:text-black'
          : 'bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10'
        }
      `}
      style={{
        height: '44px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...(isDark && !isActive && { border: '1px solid rgba(255,255,255,0.14)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)' }),
        ...(isDark && isActive && { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)' }),
      }}
    >
      {label}
    </motion.button>
  );
}

interface FilterButtonsProps {
  selectedCategory: FunctionCategory | 'tariffs';
  onSelect: (category: FunctionCategory | 'tariffs') => void;
  functions?: FunctionItem[];
  selectedFunctions?: SelectedFunction[];
  selectedPackageId?: string;
  /** Чипсы групп допов: показываются в той же линии справа от «Допы» только при selectedCategory === 'addons' */
  selectedAddonGroup?: AddonGroup | 'all';
  onAddonGroupSelect?: (group: AddonGroup | 'all') => void;
  /** При true отключает внутренние отступы — выравнивание по левому краю блока (контейнер снаружи даёт px-4/px-6) */
  alignWithBlock?: boolean;
}

const FILTERS: Array<{ value: FunctionCategory | 'tariffs'; label: string }> = [
  { value: 'tariffs', label: 'Тарифы' },
  { value: 'base', label: 'Базовый функционал' },
  { value: 'equipment', label: 'Оборудование' },
  { value: 'addons', label: 'Допы' },
];

export function FilterButtons({ selectedCategory, onSelect, functions = [], selectedFunctions = [], selectedPackageId, selectedAddonGroup = 'all', onAddonGroupSelect, alignWithBlock = false }: FilterButtonsProps) {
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
  const getSelectedCountInCategory = (category: FunctionCategory | 'tariffs'): number => {
    if (category === 'tariffs') {
      return selectedPackageId ? 1 : 0;
    }
    const selectedFunctionIds = new Set(selectedFunctions.map(sf => sf.functionId));
    return functions.filter(f => f.category === category && selectedFunctionIds.has(f.id)).length;
  };

  const handleClick = (category: FunctionCategory | 'tariffs') => {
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
      <div 
        ref={containerRef}
        className="flex flex-nowrap gap-2 md:flex-wrap md:gap-3 relative z-10 hide-scrollbar items-center" 
        style={{ 
          // На десктопе overflow: visible, иначе свечение кнопки «Тарифы» обрезается
          overflowX: isMobile ? 'auto' : 'visible',
          overflowY: isMobile ? 'hidden' : 'visible',
          WebkitOverflowScrolling: isMobile ? 'touch' : undefined,
          touchAction: isMobile ? 'pan-x' : undefined,
          paddingTop: '16px',
          paddingBottom: '16px',
          paddingLeft: alignWithBlock ? 0 : (isMobile ? '24px' : '20px'),
          paddingRight: alignWithBlock ? 0 : (isMobile ? '24px' : '20px'),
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
          const isTariffs = filter.value === 'tariffs';
          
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
          
          const isDark = theme === 'dark';
          // Стили для кнопки "Тарифы" — градиент + glass-бордер в тёмной теме
          const tariffsButtonStyle = isTariffs ? {
            color: 'white',
            border: isDark ? '1px solid rgba(255,255,255,0.22)' : 'none',
            boxShadow: isActive
              ? (isDark ? '0 0 0 1px rgba(255,255,255,0.25), inset 0 1px 0 rgba(255,255,255,0.1)' : '0 0 0 1px rgba(139, 92, 246, 0.35)')
              : (isDark ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : '0 1px 2px rgba(79, 70, 229, 0.2)'),
          } : {};

          // Glass-стиль для неактивных категорий в тёмной теме — не сливаются с фоном
          const glassInactiveStyle = isDark && !isTariffs && !isActive ? {
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
          } : {};
          const glassActiveStyle = isDark && !isTariffs && isActive ? {
            border: '1px solid rgba(255,255,255,0.25)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
          } : {};

          return (
            <ButtonComponent
              key={filter.value}
              ref={(el: HTMLButtonElement | null) => {
                if (el) {
                  buttonRefs.current[filter.value] = el;
                }
              }}
              onClick={() => handleClick(filter.value)}
              data-tariffs-btn={isTariffs || undefined}
              data-active={isActive || undefined}
              className={`
                px-4 py-2 text-sm md:text-base font-medium whitespace-nowrap flex-shrink-0 relative
                ${isTariffs ? 'font-semibold tariffs-filter-btn' : ''}
                ${
                  !isTariffs && (
                    isActive
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-black'
                      : 'bg-gray-100 dark:bg-transparent text-gray-700 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10'
                  )
                }
              `}
              style={{ 
                borderRadius: '12px',
                zIndex: 1,
                position: 'relative',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                paddingRight: selectedCount > 0 ? '40px' : undefined,
                transition: isTariffs ? 'none' : (isMobile ? undefined : 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'),
                boxShadow: isTariffs ? undefined : 'none',
                ...(isMobile ? {} : {
                  display: 'flex',
                  alignItems: 'center',
                  height: '44px',
                }),
                ...tariffsButtonStyle,
                ...glassInactiveStyle,
                ...glassActiveStyle,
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
        {/* Чипсы групп допов — в той же линии справа от «Допы», анимация появления слева направо */}
        {selectedCategory === 'addons' && onAddonGroupSelect && (
          <>
            <motion.div
              className="flex-shrink-0 w-px h-6 mx-1 hidden md:block"
              style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgb(229, 231, 235)' }}
              aria-hidden
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.2 }}
            />
            {(['all', 'extra', 'interior', 'environment'] as const).map((group, index) => (
              <AddonChip
                key={group}
                group={group}
                index={index}
                selectedAddonGroup={selectedAddonGroup}
                onSelect={onAddonGroupSelect}
                label={ADDON_GROUP_LABELS[group]}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
