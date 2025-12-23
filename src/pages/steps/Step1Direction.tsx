import { useState, useEffect, useRef } from 'react';
import { useProjectStore } from '@/store/useProjectStore';
import { Card } from '@/components/Card';
import { FixedNavigation } from '@/components/FixedNavigation';
import { playDirectionSelectSound } from '@/utils/sounds';
import { useTheme } from '@/hooks/useTheme';

export function Step1Direction() {
  const { directions, currentProject, selectDirection, updateProjectInfo, nextStep, scrollPositions, currentStep } = useProjectStore();
  const { theme } = useTheme();
  const prevStepRef = useRef<number>(currentStep);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [imageStates, setImageStates] = useState<Record<string, boolean>>({});
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [isTooltipHiding, setIsTooltipHiding] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const tooltipTimerRef = useRef<NodeJS.Timeout | null>(null);

  const selectedDirectionId = currentProject?.directionId || '';

  // Определяем мобилку
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Отслеживаем изменение шага без автоматического скролла
  useEffect(() => {
    prevStepRef.current = currentStep;
  }, [currentStep]);

  // Очищаем таймер при размонтировании компонента
  useEffect(() => {
    return () => {
      if (tooltipTimerRef.current) {
        clearTimeout(tooltipTimerRef.current);
      }
    };
  }, []);

  // Индивидуальные градиенты для каждой карточки на основе графитовых цветов их изображений (45 градусов)
  const cardGradients: Record<string, string> = {
    '1': 'linear-gradient(135deg, rgba(55, 71, 79, 0.4) 0%, rgba(69, 90, 100, 0.35) 25%, rgba(84, 110, 122, 0.3) 50%, rgba(120, 144, 156, 0.25) 75%, rgba(255, 255, 255, 0.95) 100%)', // Интерактивные макеты - графитовый
    '2': 'linear-gradient(135deg, rgba(38, 50, 56, 0.45) 0%, rgba(55, 71, 79, 0.4) 25%, rgba(69, 90, 100, 0.35) 50%, rgba(84, 110, 122, 0.3) 75%, rgba(255, 255, 255, 0.9) 100%)', // Web-платформы - графитовый с оттенками
    '3': 'linear-gradient(135deg, rgba(38, 50, 56, 0.4) 0%, rgba(55, 71, 79, 0.35) 50%, rgba(255, 255, 255, 0.95) 100%)', // Цифровые консультанты - графитовый
    '4': 'linear-gradient(135deg, rgba(55, 71, 79, 0.4) 0%, rgba(69, 90, 100, 0.35) 50%, rgba(255, 255, 255, 0.95) 100%)', // Иммерсивные 3D-туры - графитовый
    '5': 'linear-gradient(135deg, rgba(38, 50, 56, 0.4) 0%, rgba(55, 71, 79, 0.35) 50%, rgba(255, 255, 255, 0.95) 100%)', // Фотореалистичные рендеры - графитовый
    '6': 'linear-gradient(135deg, rgba(38, 50, 56, 0.4) 0%, rgba(55, 71, 79, 0.35) 50%, rgba(255, 255, 255, 0.95) 100%)', // Цифровые двойники городов - графитовый
  };

  const handleSelect = (directionId: string) => {
    // Скрываем tooltip при выборе карточки
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    setShowTooltip(null);
    
    // Если кликаем на уже выбранное направление - снимаем выделение
    if (selectedDirectionId === directionId) {
      updateProjectInfo({ directionId: '' });
      
      // Возвращаем изображение к первому состоянию при снятии выделения
      if (directionId === '1' || directionId === '2' || directionId === '3') {
        setImageStates(prev => ({
          ...prev,
          [directionId]: false // Возвращаем к первому изображению
        }));
      }
    } else {
      // Выбираем новое направление
      selectDirection(directionId);
      // Воспроизводим глухой звук выбора направления
      playDirectionSelectSound();
      
      // Вибрация на мобильных устройствах (iPhone и др.)
      try {
        const vibrate = navigator.vibrate || (navigator as any).vibrate || (navigator as any).mozVibrate || (navigator as any).webkitVibrate;
        if (vibrate && typeof vibrate === 'function') {
          vibrate.call(navigator, 50); // Короткая вибрация 50ms
        }
      } catch (e) {
        console.log('Вибрация не поддерживается:', e);
      }
      
      // Переключаем изображение при выборе для карточек с альтернативными изображениями
      if (directionId === '1' || directionId === '2' || directionId === '3') {
        setImageStates(prev => ({
          ...prev,
          [directionId]: true // Переключаем на второе изображение
        }));
      }
    }
  };

  const handleContinue = () => {
    if (selectedDirectionId) {
      nextStep();
    }
  };

  const selectedDirection = directions.find(d => d.id === selectedDirectionId);
  const hasSelection = !!selectedDirectionId;

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-black dark:text-white">
          {selectedDirection ? `Вы выбрали ${selectedDirection.title}` : 'Выберите направление проекта'}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {directions.map((direction) => {
          const isSelected = selectedDirectionId === direction.id;
          const isHovered = hoveredId === direction.id;
          // Описание показывается при hover (на ПК) или выборе (клике)
          const showDescription = isSelected || isHovered;
          
          return (
            <Card
              key={direction.id}
              hover
              onClick={() => handleSelect(direction.id)}
              onMouseEnter={(e) => {
                e.stopPropagation();
                setHoveredId(direction.id);
                // Показываем tooltip только на невыбранных карточках и только на ПК
                if (!isSelected && !isMobile) {
                  setTooltipPosition({ x: e.clientX, y: e.clientY });
                  // Очищаем предыдущий таймер, если он был
                  if (tooltipTimerRef.current) {
                    clearTimeout(tooltipTimerRef.current);
                  }
                  // Показываем tooltip через 1 секунду после наведения
                  tooltipTimerRef.current = setTimeout(() => {
                    // Проверяем, что карточка все еще не выбрана и курсор все еще на ней
                    if (!isSelected && hoveredId === direction.id) {
                      setShowTooltip(direction.id);
                    }
                  }, 1000);
                } else {
                  // Если карточка выбрана или это мобилка, скрываем tooltip
                  if (tooltipTimerRef.current) {
                    clearTimeout(tooltipTimerRef.current);
                    tooltipTimerRef.current = null;
                  }
                  setShowTooltip(null);
                }
              }}
              onMouseMove={(e) => {
                // Обновляем позицию tooltip только для невыбранных карточек на ПК
                if (!isSelected && hoveredId === direction.id && !isMobile && showTooltip === direction.id) {
                  setTooltipPosition({ x: e.clientX, y: e.clientY });
                }
              }}
              onMouseLeave={(e) => {
                e.stopPropagation();
                setHoveredId(null);
                // Очищаем таймер, если курсор ушел до показа tooltip
                if (tooltipTimerRef.current) {
                  clearTimeout(tooltipTimerRef.current);
                  tooltipTimerRef.current = null;
                }
                // Скрываем tooltip с анимацией
                setIsTooltipHiding(true);
                setTimeout(() => {
                  setShowTooltip(null);
                  setIsTooltipHiding(false);
                }, 200);
              }}
              className={`
                overflow-hidden transition-all relative flex flex-col h-full
                ${
                  isSelected
                    ? theme === 'dark' ? 'ring-1 ring-white' : 'ring-1 ring-black'
                    : ''
                }
              `}
              style={{
                opacity: hasSelection && !isSelected ? 0.6 : 1,
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isSelected 
                  ? theme === 'dark' 
                    ? '0 0 30px rgba(255, 255, 255, 0.2), 0 0 60px rgba(255, 255, 255, 0.1)' 
                    : '0 0 30px rgba(55, 71, 79, 0.4), 0 0 60px rgba(55, 71, 79, 0.2)'
                  : 'none',
                borderRadius: '18px', // Явно указываем скругление
                overflow: 'hidden', // Убеждаемся, что overflow скрыт
              }}
            >
            {/* Превью изображения */}
            {direction.previewMedia && (
              <div 
                className="aspect-video bg-gray-100 dark:bg-[#111111] overflow-hidden relative"
                style={{
                  borderTopLeftRadius: '18px',
                  borderTopRightRadius: '18px',
                }}
              >
                {/* Для карточек с альтернативными изображениями используем два изображения с плавным переходом */}
                {direction.id === '1' || direction.id === '2' || direction.id === '3' ? (
                  <>
                    {/* Первое изображение */}
                    <img
                      src={
                        direction.id === '1' ? '/interactive-mockups.png' :
                        direction.id === '2' ? '/web-platforms.png' :
                        '/digital-consultants.png'
                      }
                      alt={direction.title}
                      className="w-full h-full object-cover absolute inset-0"
                      style={{
                        borderTopLeftRadius: '18px',
                        borderTopRightRadius: '18px',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        opacity: imageStates[direction.id] ? 0 : 1,
                        visibility: imageStates[direction.id] ? 'hidden' : 'visible',
                        zIndex: 1,
                      }}
                      loading="lazy"
                    />
                    {/* Второе изображение */}
                    <img
                      src={
                        direction.id === '1' ? '/interactive-mockups-alt.png' :
                        direction.id === '2' ? '/web-platforms-alt.png' :
                        '/digital-consultants-alt.png'
                      }
                      alt={direction.title}
                      className="w-full h-full object-cover absolute inset-0"
                      style={{
                        borderTopLeftRadius: '18px',
                        borderTopRightRadius: '18px',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        opacity: imageStates[direction.id] ? 1 : 0,
                        visibility: imageStates[direction.id] ? 'visible' : 'hidden',
                        zIndex: 2,
                      }}
                      loading="lazy"
                    />
                    {/* Затемнение при выборе карточки */}
                    {isSelected && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.4)',
                          borderTopLeftRadius: '18px',
                          borderTopRightRadius: '18px',
                          zIndex: 3,
                          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                      />
                    )}
                  </>
                ) : (
                  /* Для остальных направлений - обычное изображение */
                  <>
                    <img
                      src={direction.previewMedia}
                      alt={direction.title}
                      className="w-full h-full object-cover"
                      style={{
                        borderTopLeftRadius: '18px',
                        borderTopRightRadius: '18px',
                      }}
                      loading="lazy"
                      onError={(e) => {
                        console.error('Ошибка загрузки изображения:', direction.previewMedia);
                        const target = e.target as HTMLImageElement;
                        // Пробуем альтернативный путь
                        if (target.src.includes('/city-digital-twin')) {
                          target.src = '/city-digital-twin.png';
                        } else {
                          target.src = 'https://via.placeholder.com/400x300/000000/FFFFFF?text=Изображение';
                        }
                      }}
                      onLoad={() => {
                        console.log('Изображение загружено:', direction.previewMedia);
                      }}
                    />
                    {/* Затемнение при выборе карточки */}
                    {isSelected && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.4)',
                          borderTopLeftRadius: '18px',
                          borderTopRightRadius: '18px',
                          zIndex: 3,
                          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                      />
                    )}
                  </>
                )}
                
                {/* Квадрат с галочкой в верхнем левом углу */}
                {isSelected && (
                  <div className="absolute top-3 left-3 z-10">
                    <div 
                      className={`${theme === 'dark' ? 'bg-white' : 'bg-black'} flex items-center justify-center shadow-lg`}
                      style={{
                        borderRadius: '12px',
                        width: '32px',
                        height: '32px',
                        boxShadow: theme === 'dark' 
                          ? '0 0 15px rgba(255, 255, 255, 0.3), 0 0 30px rgba(255, 255, 255, 0.2)'
                          : '0 0 15px rgba(0, 0, 0, 0.3), 0 0 30px rgba(0, 0, 0, 0.2)',
                      }}
                    >
                      <svg
                        className={`w-5 h-5 ${theme === 'dark' ? 'text-black' : 'text-white'}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        style={{
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                        }}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  </div>
                )}
                
                {/* Описание поверх изображения с progressive blur вверх (при hover или выборе) */}
                {showDescription && (
                  <div 
                    className="absolute bottom-0 left-0 right-0 z-20"
                    style={{
                      padding: '1rem',
                      paddingTop: '2rem',
                      borderBottomLeftRadius: '18px',
                      borderBottomRightRadius: '18px',
                      background: theme === 'dark'
                        ? 'linear-gradient(to top, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0.6) 50%, rgba(0, 0, 0, 0.3) 80%, rgba(0, 0, 0, 0) 100%)'
                        : 'linear-gradient(to top, rgba(31, 31, 31, 0.5) 0%, rgba(31, 31, 31, 0.3) 50%, rgba(31, 31, 31, 0.1) 80%, rgba(31, 31, 31, 0) 100%)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      maskImage: 'linear-gradient(to top, black 0%, black 60%, rgba(0,0,0,0.7) 75%, rgba(0,0,0,0.3) 90%, transparent 100%)',
                      WebkitMaskImage: 'linear-gradient(to top, black 0%, black 60%, rgba(0,0,0,0.7) 75%, rgba(0,0,0,0.3) 90%, transparent 100%)',
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      opacity: showDescription ? 1 : 0,
                      pointerEvents: 'none',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Дополнительный слой для более плавного перехода края */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        borderBottomLeftRadius: '18px',
                        borderBottomRightRadius: '18px',
                        background: theme === 'dark'
                          ? 'linear-gradient(to top, transparent 0%, rgba(0, 0, 0, 0.1) 50%, rgba(0, 0, 0, 0.2) 70%, transparent 100%)'
                          : 'linear-gradient(to top, transparent 0%, rgba(31, 31, 31, 0.05) 50%, rgba(31, 31, 31, 0.1) 70%, transparent 100%)',
                        backdropFilter: 'blur(15px)',
                        WebkitBackdropFilter: 'blur(15px)',
                        maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.2) 40%, rgba(0,0,0,0.6) 70%, black 90%, black 100%)',
                        WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.2) 40%, rgba(0,0,0,0.6) 70%, black 90%, black 100%)',
                        overflow: 'hidden',
                      }}
                    />
                    <p 
                      className="text-white relative z-10"
                      style={{
                        fontSize: '18px',
                        lineHeight: '24px',
                        opacity: 1,
                      }}
                    >
                      {direction.description}
                    </p>
                  </div>
                )}
              </div>
            )}
            
            <div 
              className="p-6"
              style={{
                borderBottomLeftRadius: '18px',
                borderBottomRightRadius: '18px',
              }}
            >
              <h3 
                className="font-bold mb-3 text-black dark:text-white"
                style={{ fontSize: '20px' }}
              >
                {direction.title}
              </h3>
            </div>
          </Card>
          );
        })}
      </div>

      {/* Отступ снизу для фиксированной навигации */}
      <div className="h-24 md:h-28"></div>
      
      {/* Фиксированная навигация */}
      <FixedNavigation
        onContinue={handleContinue}
        continueDisabled={!selectedDirectionId}
        hideCart={true}
      />

      {/* Tooltip для невыбранных карточек (только на ПК) */}
      {showTooltip && !isMobile && (
        <div
          className={`fixed pointer-events-none z-50 tooltip-animation ${isTooltipHiding ? 'hiding' : ''}`}
          style={{
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: 'translate(-50%, calc(-100% - 15px))',
            padding: 'calc(12px + 2px) calc(16px + 2px)',
            borderRadius: '12px',
            backgroundColor: theme === 'dark' 
              ? 'rgba(26, 26, 26, 0.95)' 
              : 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            whiteSpace: 'nowrap',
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
          }}
        >
          Нажмите, чтобы выбрать направление проекта
        </div>
      )}

      <style>{`
        @keyframes tooltipExpand {
          0% {
            transform: translate(-50%, calc(-100% - 15px)) scale(0);
            opacity: 0;
          }
          50% {
            transform: translate(-50%, calc(-100% - 15px)) scale(1.05);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, calc(-100% - 15px)) scale(1);
            opacity: 1;
          }
        }
        
        @keyframes tooltipShrink {
          0% {
            transform: translate(-50%, calc(-100% - 15px)) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, calc(-100% - 15px)) scale(0);
            opacity: 0;
          }
        }
        
        .tooltip-animation {
          animation: tooltipExpand 0.3s ease-out forwards;
        }
        
        .tooltip-animation.hiding {
          animation: tooltipShrink 0.2s ease-in forwards;
        }
      `}</style>
    </div>
  );
}
