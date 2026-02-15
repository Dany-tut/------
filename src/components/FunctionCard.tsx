import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { FunctionItem } from '@/types';
import { Card } from './Card';
import { formatPrice } from '@/utils/pricing';
import { useProjectStore } from '@/store/useProjectStore';
import { playAddSound, playRemoveSound } from '@/utils/sounds';
import { useTheme } from '@/hooks/useTheme';

const CARD_BORDER_RADIUS = 18;

interface FunctionCardProps {
  functionItem: FunctionItem;
}

export function FunctionCard({ functionItem }: FunctionCardProps) {
  const { addFunctionWithQty, removeFunction, currentProject } = useProjectStore();
  const { theme } = useTheme();
  
  const existingItem = currentProject?.selectedFunctions.find(
    (f) => f.functionId === functionItem.id
  );
  
  const canAddNewItem = true;
  
  const quantity = existingItem?.qty ?? 0;
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(!!existingItem && existingItem.qty > 0);
  const [playBorderFill, setPlayBorderFill] = useState(false);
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

  useEffect(() => {
    if (existingItem) {
      setIsSelected(existingItem.qty > 0);
    } else {
      setIsSelected(false);
    }
  }, [existingItem]);

  const handleCardClick = (e?: React.MouseEvent<HTMLDivElement>) => {
    if (isSelected) {
      playRemoveSound();
      removeFunction(functionItem.id);
      return;
    }
    if (canAddNewItem) {
      playAddSound();
      setPlayBorderFill(true);
      addFunctionWithQty(functionItem.id, 1);
      setTimeout(() => setPlayBorderFill(false), 600);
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
      tooltipTimerRef.current = setTimeout(() => setShowTooltip(true), 1000);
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

  return (
    <>
      <Card
        ref={cardRef}
        hover
        onClick={handleCardClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        className="overflow-hidden flex flex-col h-full min-h-0 flex-1 min-w-0 w-full transition-colors relative"
        style={{
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          borderRadius: `${CARD_BORDER_RADIUS}px`,
          overflow: 'hidden',
          ...(playBorderFill || isSelected ? { border: 'none' } : {}),
        }}
      >
        {/* Обводка по скруглению карточки; при выборе — контрастнее и заметнее */}
        <div
          className="function-card-outline absolute inset-0 pointer-events-none z-10"
          style={{
            borderRadius: `${CARD_BORDER_RADIUS}px`,
            boxShadow: `inset 0 0 0 ${playBorderFill || isSelected ? 2 : 1}px ${theme === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.45)'}`,
            opacity: playBorderFill || isSelected ? 1 : 0,
            transition: 'opacity 0.25s ease, box-shadow 0.25s ease',
            animation: isSelected ? 'functionCardOutlinePulse 2.2s ease-in-out infinite' : undefined,
          }}
          aria-hidden
        />

        {/* Превью — фиксированная высота, скругление сверху и снизу у блока с GIF/фото */}
        <div 
          className="bg-gray-100 dark:bg-[#111111] flex items-center justify-center relative flex-shrink-0 overflow-hidden"
          style={{
            height: '220px',
            minHeight: '220px',
            borderTopLeftRadius: `${CARD_BORDER_RADIUS}px`,
            borderTopRightRadius: `${CARD_BORDER_RADIUS}px`,
            borderBottomLeftRadius: `${CARD_BORDER_RADIUS}px`,
            borderBottomRightRadius: `${CARD_BORDER_RADIUS}px`,
          }}
        >
          {functionItem.previewMedia ? (
            <img
              src={functionItem.previewMedia}
              alt={functionItem.title}
              className="w-full h-full object-cover"
              style={{
                borderTopLeftRadius: `${CARD_BORDER_RADIUS}px`,
                borderTopRightRadius: `${CARD_BORDER_RADIUS}px`,
                borderBottomLeftRadius: `${CARD_BORDER_RADIUS}px`,
                borderBottomRightRadius: `${CARD_BORDER_RADIUS}px`,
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
          <div className="flex-1 min-w-0 min-h-0">
            <h3 className="text-lg md:text-xl font-semibold mb-2 text-black dark:text-white">
              {functionItem.title}
            </h3>
            <p
              className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-4 line-clamp-2"
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {functionItem.shortDescription}
            </p>
          </div>
          
          {/* Фиксированная нижняя секция */}
          <div className="flex items-center h-10 relative">
            <div className="text-lg md:text-xl font-bold leading-none text-black dark:text-white">
              {formatPrice(functionItem.priceRub * (quantity || 1))}
            </div>
            
            {/* Плюсик для невыбранных — точка, откуда идёт анимация заполнения */}
            {!isSelected && (
              <div 
                className="w-10 h-10 rounded-full bg-gray-200 dark:bg-[#252525] dark:border dark:border-white/20 flex items-center justify-center flex-shrink-0 absolute right-0 transition-opacity duration-200"
                style={{
                  opacity: isHovered ? 1 : 0.7,
                  animation: isHovered ? 'fadeIn 0.2s ease-in' : undefined,
                }}
              >
                <span className="text-gray-700 dark:text-gray-200" style={{ 
                  display: 'inline-block',
                  lineHeight: '1',
                  fontSize: '1.25rem',
                  fontWeight: '500',
                  marginTop: '-4px',
                }}>+</span>
              </div>
            )}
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
            @keyframes functionCardOutlinePulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.78; }
            }
            @media (prefers-reduced-motion: reduce) {
              .function-card-outline { animation: none !important; }
            }
          `}</style>
        </div>
      </Card>

      {/* Tooltip в портале — не участвует в сетке, карточки выровнены как в Допы */}
      {showTooltip &&
        !isSelected &&
        createPortal(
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
              backgroundColor:
                theme === 'dark'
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
              boxShadow:
                theme === 'dark'
                  ? '0 4px 12px rgba(0, 0, 0, 0.5)'
                  : '0 4px 12px rgba(0, 0, 0, 0.15)',
              border:
                theme === 'dark'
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
          </div>,
          document.body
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
