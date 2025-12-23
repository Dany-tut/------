import { useState, useEffect, useRef } from 'react';
import type { FunctionItem } from '@/types';
import { Card } from './Card';
import { formatPrice } from '@/utils/pricing';
import { useProjectStore } from '@/store/useProjectStore';
import { AnimatedNumber } from './AnimatedNumber';
import { playAddSound, playRemoveSound } from '@/utils/sounds';
import { useTheme } from '@/hooks/useTheme';

interface FunctionCardProps {
  functionItem: FunctionItem;
}

export function FunctionCard({ functionItem }: FunctionCardProps) {
  const { addFunctionWithQty, removeFunction, currentProject } = useProjectStore();
  const { theme } = useTheme();
  
  const existingItem = currentProject?.selectedFunctions.find(
    (f) => f.functionId === functionItem.id
  );
  
  // Можно добавлять любые карточки без ограничений
  const canAddNewItem = true;
  
  const [quantity, setQuantity] = useState(existingItem?.qty || 0);
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(!!existingItem && existingItem.qty > 0);
  const [animationDirection, setAnimationDirection] = useState<'up' | 'down'>('up');
  const [prevQuantity, setPrevQuantity] = useState(quantity);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [showTooltip, setShowTooltip] = useState(false);
  const [isTooltipHiding, setIsTooltipHiding] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const tooltipTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Определяем мобилку
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Синхронизируем количество с корзиной
  useEffect(() => {
    if (existingItem) {
      const newQty = existingItem.qty;
      if (newQty > quantity) {
        setAnimationDirection('up');
      } else if (newQty < quantity) {
        setAnimationDirection('down');
      }
      setPrevQuantity(quantity);
      setQuantity(newQty);
      setIsSelected(newQty > 0);
    } else {
      if (quantity > 0) {
        setAnimationDirection('down');
        setPrevQuantity(quantity);
      }
      setQuantity(0);
      setIsSelected(false);
    }
  }, [existingItem]);

  const handleCardClick = (e?: React.MouseEvent<HTMLDivElement>) => {
    // Предотвращаем клик, если кликнули на кнопки или элементы внутри селектора количества
    if (e) {
      const target = e.target as HTMLElement;
      // Проверяем, не кликнули ли на кнопку или элемент внутри селектора количества
      if (target.closest('button') || target.closest('[style*="pointer-events"]')) {
        return;
      }
    }
    
    // Если карточка не выбрана, добавляем в корзину
    if (!isSelected && canAddNewItem) {
      playAddSound();
      addFunctionWithQty(functionItem.id, 1);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isSelected) {
      // На мобилке позиционируем tooltip по центру экрана
      if (isMobile) {
        setTooltipPosition({ 
          x: window.innerWidth / 2, 
          y: window.innerHeight / 2 
        });
      } else {
        setTooltipPosition({ x: e.clientX, y: e.clientY });
      }
    }
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (!isSelected) {
      // Показываем tooltip через 1 секунду после наведения
      tooltipTimerRef.current = setTimeout(() => {
        setShowTooltip(true);
      }, 1000);
    }
  };

  const handleMouseLeave = () => {
    // Очищаем таймер, если курсор ушел до показа tooltip
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    
    setIsTooltipHiding(true);
    setTimeout(() => {
      setShowTooltip(false);
      setIsTooltipHiding(false);
    }, 200);
    setIsHovered(false);
  };

  // Очищаем таймер при размонтировании компонента
  useEffect(() => {
    return () => {
      if (tooltipTimerRef.current) {
        clearTimeout(tooltipTimerRef.current);
      }
    };
  }, []);

  const handleQuantityChange = (newQty: number, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    // Если пытаемся увеличить количество, но товар не выбран и корзина полна, не добавляем
    if (newQty > quantity && !isSelected && !canAddNewItem) {
      return;
    }
    
    const validQty = Math.max(0, Math.min(10, newQty));
    
    // Определяем направление анимации и воспроизводим звук
    if (validQty > quantity) {
      setAnimationDirection('up');
      playAddSound();
    } else if (validQty < quantity) {
      setAnimationDirection('down');
      playRemoveSound();
    }
    
    setPrevQuantity(quantity);
    setQuantity(validQty);
    
    if (validQty === 0) {
      // Если количество 0, удаляем из корзины
      removeFunction(functionItem.id);
      setIsSelected(false);
    } else {
      // Добавляем или обновляем количество
      addFunctionWithQty(functionItem.id, validQty);
      setIsSelected(true);
    }
  };

  return (
    <>
      <Card
        ref={cardRef}
        hover
        onClick={handleCardClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        className={`overflow-hidden flex flex-col h-full transition-colors ${
          isSelected ? 'ring-1 ring-black dark:ring-white' : ''
        }`}
        style={{
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          borderRadius: '18px', // Явно указываем скругление
          overflow: 'hidden', // Убеждаемся, что overflow скрыт
        }}
      >
        {/* Превью */}
        <div 
          className="aspect-video bg-gray-100 dark:bg-[#111111] flex items-center justify-center relative"
          style={{
            borderTopLeftRadius: '18px',
            borderTopRightRadius: '18px',
          }}
        >
          {functionItem.previewMedia ? (
            <img
              src={functionItem.previewMedia}
              alt={functionItem.title}
              className="w-full h-full object-cover"
              style={{
                borderTopLeftRadius: '18px',
                borderTopRightRadius: '18px',
              }}
            />
          ) : (
            <div className="text-center text-gray-500 dark:text-gray-400 p-4">
              <svg
                className="w-12 h-12 mx-auto mb-2 text-gray-400 dark:text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <p className="text-xs md:text-sm font-medium">GIF анимация</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">Добавьте GIF в настройках</p>
            </div>
          )}
        </div>

        {/* Контент */}
        <div 
          className="p-6 flex flex-col flex-1"
          style={{
            borderBottomLeftRadius: '18px',
            borderBottomRightRadius: '18px',
          }}
        >
          <div className="flex-1">
            <h3 className="text-lg md:text-xl font-semibold mb-2 text-black dark:text-white">
              {functionItem.title}
            </h3>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-4">
              {functionItem.shortDescription}
            </p>
          </div>
          
          {/* Фиксированная нижняя секция для выравнивания */}
          <div className="flex items-center h-10 relative">
            <div className="text-lg md:text-xl font-bold leading-none text-black dark:text-white">
              <AnimatedNumber 
                value={formatPrice(functionItem.priceRub * quantity || functionItem.priceRub)} 
                direction={animationDirection}
              />
            </div>
            
            {/* Круг с иконкой + для невыбранных карточек при ховере */}
            {isHovered && !isSelected && (
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-[#111111] flex items-center justify-center flex-shrink-0 absolute right-0 pointer-events-none"
                style={{
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  borderRadius: '50%',
                  animation: 'fadeIn 0.2s ease-in',
                }}
              >
                <span className="text-gray-700 dark:text-gray-300" style={{ 
                  display: 'inline-block',
                  lineHeight: '1',
                  fontSize: '1.25rem',
                  fontWeight: '500',
                  marginTop: '-4px',
                }}>+</span>
              </div>
            )}
            
            {/* Селектор количества - всегда занимает место для выравнивания */}
            <div 
              className="flex items-center gap-2 h-10 absolute right-0"
              style={{
                minWidth: isSelected ? (isHovered ? 'auto' : '3rem') : '0',
                opacity: isSelected ? 1 : 0,
                visibility: isSelected ? 'visible' : 'hidden',
                pointerEvents: isSelected ? 'auto' : 'none',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              {/* Кнопка минус - всегда рендерится, но скрывается через opacity и width */}
              <button
                onClick={(e) => handleQuantityChange(quantity - 1, e)}
                disabled={quantity <= 0}
                className={`
                  flex items-center justify-center font-medium flex-shrink-0 overflow-hidden
                  ${quantity <= 0 
                    ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border border-gray-200 dark:border-[#2A2A2A]' 
                    : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white border border-gray-300 dark:border-[#3A3A3A] hover:bg-gray-50 dark:hover:bg-[#252525]'
                  }
                `}
                style={{
                  width: isHovered ? '40px' : '0',
                  height: '40px',
                  borderRadius: '8px',
                  opacity: isHovered ? 1 : 0,
                  marginRight: isHovered ? '0' : '0',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.1s ease-out',
                  lineHeight: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: isHovered ? 'auto' : 'none',
                }}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  style={{ strokeWidth: 2.5 }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 12H4"
                  />
                </svg>
              </button>
              
              {/* Таблетка с числом */}
              <div
                className="px-4 py-2 text-sm md:text-base font-semibold border border-gray-300 dark:border-[#1A1A1A] bg-white dark:bg-[#0A0A0A] text-black dark:text-white text-center min-w-[3rem] h-10 flex items-center justify-center leading-none relative overflow-hidden"
                style={{ 
                  borderRadius: '12px',
                  lineHeight: '1',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                <AnimatedNumber 
                  value={quantity}
                  direction={animationDirection}
                  style={{ 
                    lineHeight: '1',
                  }}
                />
              </div>
              
              {/* Кнопка плюс - всегда рендерится, но скрывается через opacity и width */}
              <button
                onClick={(e) => handleQuantityChange(quantity + 1, e)}
                disabled={quantity >= 10}
                className={`
                  flex items-center justify-center font-medium flex-shrink-0 overflow-hidden
                  ${quantity >= 10 
                    ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border border-gray-200 dark:border-[#2A2A2A]' 
                    : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white border border-gray-300 dark:border-[#3A3A3A] hover:bg-gray-50 dark:hover:bg-[#252525]'
                  }
                `}
                style={{
                  width: isHovered ? '40px' : '0',
                  height: '40px',
                  borderRadius: '8px',
                  opacity: isHovered ? 1 : 0,
                  marginLeft: isHovered ? '0' : '0',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.1s ease-out',
                  lineHeight: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: isHovered ? 'auto' : 'none',
                }}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  style={{ strokeWidth: 2.5 }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
              </button>
            </div>
          </div>
          <style>{`
            @keyframes fadeIn {
              from {
                opacity: 0;
                transform: scale(0.8);
              }
              to {
                opacity: 1;
                transform: scale(1);
              }
            }
          `}</style>
        </div>
      </Card>

      {/* Tooltip, следующий за курсором */}
      {showTooltip && !isSelected && (
        <div
          className={`fixed pointer-events-none z-50 tooltip-animation ${isTooltipHiding ? 'hiding' : ''}`}
          style={{
            left: isMobile ? '50%' : `${tooltipPosition.x}px`,
            top: isMobile ? 'auto' : `${tooltipPosition.y}px`,
            bottom: isMobile ? '100px' : 'auto',
            transform: isMobile 
              ? 'translateX(-50%)' 
              : 'translate(-50%, calc(-100% - 40px))',
            padding: 'calc(12px + 2px) calc(16px + 2px)',
            borderRadius: '12px',
            backgroundColor: theme === 'dark' 
              ? 'rgba(26, 26, 26, 0.95)' 
              : 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            whiteSpace: isMobile ? 'normal' : 'nowrap',
            maxWidth: isMobile ? 'calc(100vw - 32px)' : 'none',
            width: isMobile ? 'auto' : 'auto',
            fontSize: '14px',
            color: theme === 'dark' ? '#fff' : '#000',
            fontWeight: '500',
            transformOrigin: 'center bottom',
            boxShadow: theme === 'dark' 
              ? '0 4px 12px rgba(0, 0, 0, 0.5)' 
              : '0 4px 12px rgba(0, 0, 0, 0.15)',
            border: theme === 'dark' 
              ? '1px solid rgba(255, 255, 255, 0.1)' 
              : '1px solid rgba(0, 0, 0, 0.1)',
            textAlign: isMobile ? 'center' : 'left',
            lineHeight: isMobile ? '1.4' : '1.2',
          }}
        >
          {isMobile ? (
            <>
              Нажмите, чтоб выбрать<br />
              интересующий вас функционал 😊
            </>
          ) : (
            'Нажмите, чтоб выбрать интересующий вас функционал 😊'
          )}
        </div>
      )}
      <style>{`
        @keyframes tooltipExpand {
          0% {
            opacity: 0;
            transform: translate(-50%, calc(-100% - 40px)) scale(0);
          }
          50% {
            opacity: 1;
            transform: translate(-50%, calc(-100% - 40px)) scale(1.05);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, calc(-100% - 40px)) scale(1);
          }
        }
        
        @keyframes tooltipShrink {
          0% {
            opacity: 1;
            transform: translate(-50%, calc(-100% - 40px)) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, calc(-100% - 40px)) scale(0);
          }
        }
        
        .tooltip-animation {
          animation: tooltipExpand 0.3s ease-out forwards;
        }
        
        .tooltip-animation.hiding {
          animation: tooltipShrink 0.2s ease-in forwards;
        }
      `}</style>
    </>
  );
}
