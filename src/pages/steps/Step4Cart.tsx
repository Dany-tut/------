import { useState, useEffect, useRef } from 'react';
import { useProjectStore } from '@/store/useProjectStore';
import { formatPrice } from '@/utils/pricing';
import { FileUpload } from '@/components/FileUpload';
import { FixedNavigation } from '@/components/FixedNavigation';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { playAddSound, playRemoveSound, playTrashSound, playButtonVibrateSound, playSuccessSound } from '@/utils/sounds';
import { motion, AnimatePresence } from 'framer-motion';
import Lottie from 'lottie-react';
import successCheckAnimation from '@/assets/success-check.json';
import { InteractiveEye } from '@/components/InteractiveEye';
import { useTheme } from '@/hooks/useTheme';

export function Step4Cart() {
  const { theme } = useTheme();
  const {
    currentProject,
    functions,
    updateFunctionQty,
    removeFunction,
    updatePricingSettings,
    addLink,
    removeLink,
    sendProject,
    prevStep,
    scrollPositions,
    currentStep,
  } = useProjectStore();

  const [newLink, setNewLink] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [qtyDirections, setQtyDirections] = useState<Record<string, 'up' | 'down'>>({});
  const [hoveredDeleteId, setHoveredDeleteId] = useState<string | null>(null);
  const [hoveredDeleteLinkIndex, setHoveredDeleteLinkIndex] = useState<number | null>(null);
  const [isDiscountPercentHovered, setIsDiscountPercentHovered] = useState(false);
  const [swipedCardId, setSwipedCardId] = useState<string | null>(null);
  const [dragX, setDragX] = useState<Record<string, number>>({});
  const [movingCardIds, setMovingCardIds] = useState<Set<string>>(new Set());
  const [isMobile, setIsMobile] = useState(false);
  const [vibratedCardIds, setVibratedCardIds] = useState<Set<string>>(new Set());
  const [snapToOriginIds, setSnapToOriginIds] = useState<Set<string>>(new Set());

  const prevStepRef = useRef<number>(currentStep);
  const hasRestoredScroll = useRef(false);

  // Отслеживаем изменение шага без автоматического скролла
  useEffect(() => {
    prevStepRef.current = currentStep;
  }, [currentStep]);

  // Сохранение позиции скролла при скролле
  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    
    const handleScroll = () => {
      if (hasRestoredScroll.current) {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
          const currentScroll = window.scrollY || window.pageYOffset || document.documentElement.scrollTop;
          // Сохраняем позицию в store
          const { scrollPositions: currentPositions } = useProjectStore.getState();
          useProjectStore.setState({
            scrollPositions: {
              ...currentPositions,
              [currentStep]: currentScroll,
            },
          });
        }, 150);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [currentStep]);

  // Определяем мобилку
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const copyLinkButtonEffect = useHoverRadialEffect();
  const addLinkButtonEffect = useHoverRadialEffect();

  // Воспроизводим звук при успешной отправке
  useEffect(() => {
    if (isSent) {
      playSuccessSound();
    }
  }, [isSent]);

  // Сбрасываем hoveredDeleteId если карточка была удалена
  useEffect(() => {
    if (currentProject) {
      const selectedFunctionIds = new Set(currentProject.selectedFunctions.map(sf => sf.functionId));
      // Сбрасываем hoveredDeleteId если карточка больше не существует
      if (hoveredDeleteId && !selectedFunctionIds.has(hoveredDeleteId)) {
        setHoveredDeleteId(null);
      }
    }
  }, [currentProject?.selectedFunctions, hoveredDeleteId, currentProject]);

  if (!currentProject) return null;

  const selectedFunctions = currentProject.selectedFunctions
    .map((sf) => {
      const func = functions.find((f) => f.id === sf.functionId);
      return func ? { ...func, qty: sf.qty } : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  const handleSend = async () => {
    setIsSending(true);
    try {
      await sendProject();
      setIsSent(true);
    } catch (error) {
      alert('Ошибка отправки заявки');
    } finally {
      setIsSending(false);
    }
  };

  if (isSent) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <motion.div 
          className="w-32 h-32 mx-auto mb-4 relative success-check-glow"
          initial={{ scale: 1 }}
          animate={{
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{
            filter: isMobile 
              ? (theme === 'dark'
                ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20)) drop-shadow(0 0 30px rgba(0, 255, 120, 0.15))'
                : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15)) drop-shadow(0 0 30px rgba(34, 197, 94, 0.10))')
              : 'none',
            WebkitFilter: isMobile 
              ? (theme === 'dark'
                ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20)) drop-shadow(0 0 30px rgba(0, 255, 120, 0.15))'
                : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15)) drop-shadow(0 0 30px rgba(34, 197, 94, 0.10))')
              : 'none',
            animation: isMobile ? 'green-glow-pulse 2s ease-in-out infinite' : 'none',
            willChange: isMobile ? 'filter' : 'auto',
            zIndex: 1,
            position: 'relative',
          }}
        >
          {/* Слабое свечение вокруг галочки - только на мобилке */}
          {isMobile && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: theme === 'dark' 
                  ? 'radial-gradient(circle, rgba(0, 255, 120, 0.15) 0%, rgba(0, 255, 120, 0.08) 50%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.06) 50%, transparent 70%)',
                filter: 'blur(12px)',
                WebkitFilter: 'blur(12px)',
                zIndex: 0,
                pointerEvents: 'none',
                animation: 'green-glow-pulse 2s ease-in-out infinite',
              }}
            />
          )}
          <div
            style={{
              filter: isMobile 
                ? (theme === 'dark'
                  ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20))'
                  : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15))')
                : 'none',
              WebkitFilter: isMobile 
                ? (theme === 'dark'
                  ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20))'
                  : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15))')
                : 'none',
              width: '100%',
              height: '100%',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <Lottie
              animationData={successCheckAnimation}
              loop={false}
              autoplay={true}
              style={{ 
                width: '128px', 
                height: '128px',
                filter: isMobile 
                  ? (theme === 'dark'
                    ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20))'
                    : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15))')
                  : 'none',
                WebkitFilter: isMobile 
                  ? (theme === 'dark'
                    ? 'drop-shadow(0 0 10px rgba(0, 255, 120, 0.25)) drop-shadow(0 0 20px rgba(0, 255, 120, 0.20))'
                    : 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.20)) drop-shadow(0 0 20px rgba(34, 197, 94, 0.15))')
                  : 'none',
                position: 'relative',
                zIndex: 3,
              }}
            />
          </div>
        </motion.div>
        <h2 className="text-2xl font-bold mb-4 text-black dark:text-white">Заявка успешно отправлена!</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Мы свяжемся с вами в ближайшее время
        </p>
        <motion.button
          ref={copyLinkButtonEffect.buttonRef}
          onClick={() => {
            if (!isCopied) {
              navigator.clipboard.writeText(window.location.href);
              setIsCopied(true);
            }
          }}
          onMouseEnter={(e) => {
            if (!isCopied) {
              copyLinkButtonEffect.handleMouseEnter(e);
            }
          }}
          onMouseLeave={(e) => {
            if (!isCopied) {
              copyLinkButtonEffect.handleMouseLeave(e);
            }
          }}
          onMouseMove={(e) => {
            if (!isCopied) {
              copyLinkButtonEffect.handleMouseMove(e);
            }
          }}
          onWheel={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          disabled={isCopied}
          className={`px-6 py-3 font-medium transition-all overflow-hidden rounded-lg ${
            isCopied 
              ? 'bg-gray-300 dark:bg-[#111111] text-gray-500 dark:text-gray-400 cursor-not-allowed' 
              : 'bg-gray-900 dark:bg-gray-400 text-white dark:text-black shadow-lg dark:shadow-gray-600/50'
          }`}
          style={{
            borderRadius: '12px',
            ...(isCopied ? {} : {
              ...copyLinkButtonEffect.getButtonStyle(),
              // Переопределяем фон для темной темы, чтобы кнопка была светлее серой
              backgroundColor: theme === 'dark' ? '#9CA3AF' : undefined,
              color: theme === 'dark' ? '#000000' : undefined,
              background: theme === 'dark' ? '#9CA3AF' : undefined,
            }),
          }}
          initial={false}
          animate={{
            scale: isCopied ? [1, 1.05, 1] : 1,
          }}
          transition={{
            duration: 0.3,
            ease: [0.4, 0, 0.2, 1],
          }}
        >
          <span className="relative z-10">
            {isCopied ? 'Скопировано' : 'Скопировать ссылку'}
          </span>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-black dark:text-white">Корзина</h1>
        <p className="text-gray-600 dark:text-gray-400">Проверьте выбранные функции и настройте параметры расчета</p>
      </div>

      {/* Список функций */}
      <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] px-4 py-0 md:px-6 md:py-6">
        {selectedFunctions.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-5 pb-0">
            <div className="flex items-center justify-center gap-3" style={{ marginBottom: '5px' }}>
              <InteractiveEye size={40} />
              <InteractiveEye size={40} />
            </div>
          </div>
        ) : (
          <div>
            {selectedFunctions.map((func, index) => {
                  const currentDragX = dragX[func.id] || 0;
                  const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 768;
                  const vibrateThreshold = screenWidth * 0.4; // 40% для вибрации
                  const deleteThreshold = screenWidth * 0.6; // 60% для удаления
                  const absX = Math.abs(currentDragX);
                  const swipeProgress = absX / screenWidth; // Прогресс свайпа от 0 до 1
                  const shouldDelete = absX >= deleteThreshold;
                  const isSwiping = swipedCardId === func.id;
                  const shouldSnapToOrigin = snapToOriginIds.has(func.id);
                  
                  // Вычисляем смещение для карточек ниже активной при свайпе
                  const activeCardIndex = selectedFunctions.findIndex(f => swipedCardId === f.id);
                  const isBelowActive = isMobile && activeCardIndex !== -1 && index > activeCardIndex;
                  const activeCardDragX = activeCardIndex !== -1 ? dragX[selectedFunctions[activeCardIndex].id] || 0 : 0;
                  const activeCardAbsX = Math.abs(activeCardDragX);
                  // Убрали scale анимацию, поэтому syncOffset = 0
                  const syncOffset = 0;
                  
                  // Резиновые состояния иконки мусорки
                  // 0-50%: слегка уменьшена и сплющена, затем выравнивается
                  // >50%: растягивается и увеличивается
                  const getTrashIconScale = () => {
                    if (absX === 0) return { scale: 0, scaleX: 1, scaleY: 1 };
                    if (swipeProgress <= 0.5) {
                      // От 0 до 50%: от сплющенного состояния к нормальному
                      const progress = swipeProgress / 0.5; // 0 до 1 в пределах 0-50%
                      return {
                        scale: 0.85 + (progress * 0.15), // От 0.85 до 1.0
                        scaleX: 0.7 + (progress * 0.3), // От 0.7 до 1.0 (сплющено по X)
                        scaleY: 1.1 - (progress * 0.1), // От 1.1 до 1.0 (растянуто по Y)
                      };
                    } else {
                      // От 50% до 100%: растягивается и увеличивается
                      const progress = (swipeProgress - 0.5) / 0.5; // 0 до 1 в пределах 50-100%
                      return {
                        scale: 1.0 + (progress * 0.15), // От 1.0 до 1.15
                        scaleX: 1.0 + (progress * 0.2), // От 1.0 до 1.2 (растягивается по X)
                        scaleY: 1.0 - (progress * 0.1), // От 1.0 до 0.9 (сжимается по Y)
                      };
                    }
                  };
                  const trashIconScale = getTrashIconScale();
              
              // Фиксированные отступы без расширения
              const dynamicPadding = -10; // Отрицательный отступ -10px в обе стороны, фиксированный
              
              return (
              <motion.div 
                key={func.id} 
                layout={false} // Отключаем layout анимацию полностью для стабильности
                className="relative border-b border-gray-200 dark:border-[#1A1A1A] last:border-0"
                animate={isMobile ? {
                  y: 0, // Всегда y=0 для всех карточек
                } : {}}
                transition={isMobile ? {
                  y: {
                    duration: 0, // Мгновенная фиксация для всех карточек
                  },
                } : undefined}
                style={{ 
                  overflow: 'visible',
                  paddingLeft: isMobile ? `${dynamicPadding}px` : '0',
                  paddingRight: isMobile ? `${dynamicPadding}px` : '0',
                  position: 'relative', // Всегда relative для стабильного layout
                  top: isMobile ? '0 !important' : undefined, // Жесткая фиксация top всегда на мобилке
                  transform: isMobile ? 'translateY(0px) !important' : undefined, // Принудительно фиксируем Y всегда на мобилке
                  marginTop: isMobile ? '0 !important' : undefined, // Жесткая фиксация marginTop всегда на мобилке
                  marginBottom: isMobile ? '0 !important' : undefined, // Жесткая фиксация marginBottom всегда на мобилке
                }}
                transition={{}}
              >
                 {/* Фон корзины при свайпе слева - только на мобилке */}
                 <motion.div
                   className="absolute top-0 bottom-0 flex items-center justify-center bg-red-500 dark:bg-red-600 z-0 md:hidden"
                   initial={{ 
                     width: 0,
                     opacity: 0,
                     y: 0,
                     translateY: 0,
                   }}
                   animate={{ 
                     width: currentDragX > 0 ? currentDragX + 40 : 0, // +40px для большего нахлеста под белую карточку
                     opacity: currentDragX > 0 ? Math.min(currentDragX / 10, 1) : 0, // Мгновенное появление (при 10px вместо 50px)
                     y: 0, // Фиксируем вертикальную позицию
                     translateY: 0, // Фиксируем translateY
                   }}
                   transition={{
                     width: {
                       duration: 0, // Мгновенное изменение ширины
                     },
                     opacity: {
                       duration: 0, // Мгновенное изменение прозрачности
                     },
                     y: {
                       duration: 0, // Мгновенная фиксация Y
                     },
                     translateY: {
                       duration: 0, // Мгновенная фиксация translateY
                     },
                   }}
                   style={{ 
                     borderTopLeftRadius: '18px', // Внешнее скругление
                     borderBottomLeftRadius: '18px', // Внешнее скругление
                     borderTopRightRadius: '0', // Убираем внутреннее скругление
                     borderBottomRightRadius: '0', // Убираем внутреннее скругление
                     left: '-18px', // По краю внешнего блока -18px
                     height: '100%',
                     top: 0, // Фиксируем top
                     transform: 'translateY(0px) !important', // Принудительно фиксируем Y
                     willChange: 'width, opacity', // Оптимизация
                   }}
                 >
                   <motion.svg
                     className="w-8 h-8 text-white"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                     animate={{ 
                       scale: currentDragX > 0 ? trashIconScale.scale : 0,
                       scaleX: currentDragX > 0 ? trashIconScale.scaleX : 1,
                       scaleY: currentDragX > 0 ? trashIconScale.scaleY : 1,
                     }}
                     transition={{
                       scale: {
                         duration: 0.25, // Плавное появление/исчезновение
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                       scaleX: {
                         duration: 0.3, // Более плавная деформация по X
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                       scaleY: {
                         duration: 0.3, // Более плавная деформация по Y
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                     }}
                   >
                     <path
                       strokeLinecap="round"
                       strokeLinejoin="round"
                       strokeWidth={2}
                       d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                     />
                   </motion.svg>
                 </motion.div>
                 
                 {/* Фон корзины при свайпе справа - только на мобилке */}
                 <motion.div
                   className="absolute top-0 bottom-0 flex items-center justify-center bg-red-500 dark:bg-red-600 z-0 md:hidden"
                   initial={{ 
                     width: 0,
                     opacity: 0,
                     y: 0,
                     translateY: 0,
                   }}
                   animate={{ 
                     width: currentDragX < 0 ? Math.abs(currentDragX) + 40 : 0, // +40px для большего нахлеста под белую карточку
                     opacity: currentDragX < 0 ? Math.min(Math.abs(currentDragX) / 10, 1) : 0, // Мгновенное появление (при 10px вместо 50px)
                     y: 0, // Фиксируем вертикальную позицию
                     translateY: 0, // Фиксируем translateY
                   }}
                   transition={{
                     width: {
                       duration: 0, // Мгновенное изменение ширины
                     },
                     opacity: {
                       duration: 0, // Мгновенное изменение прозрачности
                     },
                     y: {
                       duration: 0, // Мгновенная фиксация Y
                     },
                     translateY: {
                       duration: 0, // Мгновенная фиксация translateY
                     },
                   }}
                   style={{ 
                     borderTopLeftRadius: '0', // Убираем внутреннее скругление
                     borderBottomLeftRadius: '0', // Убираем внутреннее скругление
                     borderTopRightRadius: '18px', // Внешнее скругление
                     borderBottomRightRadius: '18px', // Внешнее скругление
                     right: '-18px', // По краю внешнего блока -18px
                     height: '100%',
                     top: 0, // Фиксируем top
                     transform: 'translateY(0px) !important', // Принудительно фиксируем Y
                     willChange: 'width, opacity', // Оптимизация
                   }}
                 >
                   <motion.svg
                     className="w-8 h-8 text-white"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                     animate={{ 
                       scale: currentDragX < 0 ? trashIconScale.scale : 0,
                       scaleX: currentDragX < 0 ? trashIconScale.scaleX : 1,
                       scaleY: currentDragX < 0 ? trashIconScale.scaleY : 1,
                     }}
                     transition={{
                       scale: {
                         duration: 0.25, // Плавное появление/исчезновение
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                       scaleX: {
                         duration: 0.3, // Более плавная деформация по X
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                       scaleY: {
                         duration: 0.3, // Более плавная деформация по Y
                         ease: [0.34, 1.56, 0.64, 1], // Резиновая кривая
                       },
                     }}
                   >
                     <path
                       strokeLinecap="round"
                       strokeLinejoin="round"
                       strokeWidth={2}
                       d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                     />
                   </motion.svg>
                 </motion.div>
                
              <motion.div
                layout={false} // Отключаем layout анимацию полностью для стабильности
                onLayoutAnimationStart={() => {
                  if (!isMobile) {
                    setMovingCardIds(prev => new Set(prev).add(func.id));
                  }
                }}
                onLayoutAnimationComplete={() => {
                  if (!isMobile) {
                    setMovingCardIds(prev => {
                      const newSet = new Set(prev);
                      newSet.delete(func.id);
                      return newSet;
                    });
                  }
                }}
                drag={isMobile ? "x" : false}
                dragConstraints={isMobile ? { left: -screenWidth, right: screenWidth } : undefined}
                dragElastic={isMobile ? 0 : undefined} // Убираем упругость для плавного движения
                dragMomentum={isMobile ? false : undefined} // Отключаем инерцию для точного контроля
                dragPropagation={false} // Предотвращаем распространение drag на родительские элементы
                dragDirectionLock={isMobile ? true : undefined} // Блокируем вертикальное движение
                whileDrag={isMobile ? { 
                  y: 0, // Фиксируем Y во время drag
                  translateY: 0, // Фиксируем translateY
                  top: 0, // Фиксируем top во время drag
                  marginTop: 0, // Фиксируем marginTop
                  marginBottom: 0, // Фиксируем marginBottom
                } : undefined} // Фиксируем Y во время drag
                onDragStart={() => {
                  if (!isMobile) return;
                  // Короткий звук вибрации при начале свайпа
                  playButtonVibrateSound();
                  // Вибрация при старте свайпа
                  try {
                    const vibrate = navigator.vibrate || (navigator as any).vibrate || (navigator as any).mozVibrate || (navigator as any).webkitVibrate;
                    if (vibrate && typeof vibrate === 'function') {
                      vibrate.call(navigator, 30); // Короткая вибрация при старте
                    }
                  } catch (e) {
                    console.log('Вибрация не поддерживается:', e);
                  }
                  // Сбрасываем состояние вибрации при начале нового свайпа
                  setVibratedCardIds(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(func.id);
                    return newSet;
                  });
                }}
                onDrag={(_, info) => {
                  if (!isMobile) return;
                  // Игнорируем вертикальное движение, используем только горизонтальное
                  const newX = info.offset.x;
                  setDragX(prev => ({ ...prev, [func.id]: newX }));
                  if (!isSwiping && Math.abs(newX) > 10) {
                    setSwipedCardId(func.id);
                  }
                  // Вибрация при пересечении 40% экрана (один раз)
                  const absX = Math.abs(newX);
                  const threshold = screenWidth * 0.4;
                  if (absX >= threshold && !vibratedCardIds.has(func.id)) {
                    // Вибрация - используем более надежный способ
                    try {
                      const vibrate = navigator.vibrate || (navigator as any).vibrate || (navigator as any).mozVibrate || (navigator as any).webkitVibrate;
                      if (vibrate && typeof vibrate === 'function') {
                        vibrate.call(navigator, 50);
                        setVibratedCardIds(prev => new Set(prev).add(func.id));
                      }
                    } catch (e) {
                      console.log('Вибрация не поддерживается:', e);
                    }
                  }
                }}
                onDragEnd={(_, info) => {
                  if (!isMobile) return;
                  const absX = Math.abs(info.offset.x);
                  const deleteThreshold = screenWidth * 0.6; // 60% для удаления
                  if (absX >= deleteThreshold) {
                    // Звук удаления
                    playTrashSound();
                    // Вибрация при удалении
                    try {
                      const vibrate = navigator.vibrate || (navigator as any).vibrate || (navigator as any).mozVibrate || (navigator as any).webkitVibrate;
                      if (vibrate && typeof vibrate === 'function') {
                        vibrate.call(navigator, [50, 30, 50]); // Паттерн вибрации
                      }
                    } catch (e) {
                      console.log('Вибрация при удалении не поддерживается:', e);
                    }
                    // Сбрасываем hoveredDeleteId если удаляется эта карточка
                    if (hoveredDeleteId === func.id) {
                      setHoveredDeleteId(null);
                    }
                    // Удаление с небольшой задержкой для анимации
                    setTimeout(() => {
                      removeFunction(func.id);
                    }, 200);
                  } else {
                    // Возврат на место с магнитным эффектом - плавная анимация
                    setSwipedCardId(null);
                    setVibratedCardIds(prev => {
                      const newSet = new Set(prev);
                      newSet.delete(func.id);
                      return newSet;
                    });
                    // Активируем плавный возврат в исходное положение
                    setSnapToOriginIds(prev => new Set(prev).add(func.id));
                    setDragX(prev => ({ ...prev, [func.id]: 0 }));
                    // Сбрасываем флаг после завершения анимации
                    setTimeout(() => {
                      setSnapToOriginIds(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(func.id);
                        return newSet;
                      });
                    }, 500);
                  }
                }}
                animate={isMobile ? {
                  x: shouldSnapToOrigin ? 0 : undefined,
                  y: 0, // Всегда y=0 для внутренней карточки - вертикальная позиция контролируется родителем
                  translateY: 0, // Явно фиксируем translateY
                  top: 0, // Фиксируем top при анимации
                } : {}}
                transition={{
                  y: isMobile ? {
                    duration: 0, // Мгновенная фиксация для всех карточек
                  } : undefined,
                  top: isMobile ? {
                    duration: 0, // Мгновенная фиксация top всегда на мобилке
                  } : undefined,
                  x: isMobile && shouldSnapToOrigin ? {
                    type: 'spring',
                    stiffness: 300,
                    damping: 30,
                    mass: 0.5,
                  } : isMobile ? {
                    duration: 0, // Мгновенное обновление x во время drag для плавности
                  } : undefined,
                }}
                className="flex flex-col md:flex-row md:items-center md:justify-between py-3 md:py-4 px-4 md:px-6 relative bg-white dark:bg-[#0A0A0A]"
                data-card-id={func.id}
                style={{ 
                  cursor: isMobile ? 'grab' : 'default',
                  touchAction: isMobile ? 'pan-x' : 'auto',
                  width: isMobile ? '100%' : 'auto', // Фиксируем ширину на мобилке
                  flexShrink: 0, // Не сжимается при свайпе
                  borderRadius: '18px', // Ровные скругления
                  boxShadow: isMobile && (Math.abs(currentDragX) > 0) 
                    ? '0 2px 8px rgba(0, 0, 0, 0.15)' 
                    : 'none', // Легкая тень на красную подложку при свайпе
                  zIndex: isMobile && absX > 0 ? 20 : 10, // Увеличиваем z-index при свайпе, чтобы карточка была над всеми
                  position: 'relative', // Явно указываем позиционирование
                  transform: isMobile ? 'translateY(0px) !important' : undefined, // Принудительно фиксируем Y всегда
                  willChange: isMobile ? 'transform' : undefined, // Оптимизация для производительности
                  alignSelf: isMobile ? 'stretch' : undefined, // Выравнивание по вертикали
                  top: isMobile ? '0 !important' : undefined, // Жесткая фиксация top всегда на мобилке
                  marginTop: isMobile ? '0 !important' : undefined, // Жесткая фиксация marginTop всегда на мобилке
                  marginBottom: isMobile ? '0 !important' : undefined, // Жесткая фиксация marginBottom всегда на мобилке
                }}
              >
                {/* Контент плашки с blur, scale и shake эффектом для ПК */}
                <motion.div
                  className="flex-1 flex flex-col md:flex-row md:items-center gap-3 md:gap-4"
                  animate={{
                    filter: (!isMobile && hoveredDeleteId === func.id) ? 'blur(4px)' : 'blur(0px)',
                    scale: (!isMobile && hoveredDeleteId === func.id) ? 0.95 : 1,
                    x: (!isMobile && hoveredDeleteId === func.id) ? [0, -1, 1, -0.5, 0.5, 0] : 0,
                    y: (!isMobile && hoveredDeleteId === func.id) ? [0, 0.5, -0.5, 0.3, -0.3, 0] : 0,
                    transformOrigin: 'center center',
                  }}
                  transition={{
                    filter: {
                      duration: 0.6,
                      ease: [0.4, 0, 0.2, 1],
                    },
                    scale: {
                      duration: 0.6,
                      ease: [0.4, 0, 0.2, 1],
                    },
                    x: {
                      duration: (!isMobile && hoveredDeleteId === func.id) ? 0.5 : 0,
                      ease: 'linear',
                      repeat: (!isMobile && hoveredDeleteId === func.id) ? Infinity : 0,
                    },
                    y: {
                      duration: (!isMobile && hoveredDeleteId === func.id) ? 0.5 : 0,
                      ease: 'linear',
                      repeat: (!isMobile && hoveredDeleteId === func.id) ? Infinity : 0,
                    },
                  }}
                >
                  {/* Название функции во всю ширину на мобилке */}
                  <div 
                    className="flex-1 w-full md:pr-0"
                  >
                    <h3 className="font-semibold text-sm md:text-base text-black dark:text-white">{func.title}</h3>
                    <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400">{func.shortDescription}</p>
                  </div>
                  {/* Стоимость слева и кнопки +/- справа на мобилке */}
                  <div 
                    className="flex items-center justify-between gap-2 md:gap-4 w-full md:w-auto md:relative md:right-auto"
                  >
                    {/* Стоимость на мобилке - слева */}
                    <div className="text-base md:hidden font-semibold text-black dark:text-white">
                      <AnimatedNumber value={formatPrice(func.priceRub * func.qty)} direction="up" />
                    </div>
                        <div 
                          className="flex items-center gap-2 ml-auto"
                          style={{
                            opacity: isMobile && absX > 0 ? 0 : 1,
                            transition: 'opacity 0.2s ease',
                            willChange: 'opacity',
                            pointerEvents: isMobile && absX > 0 ? 'none' : 'auto',
                            transform: 'translateZ(0)',
                            backfaceVisibility: 'hidden',
                          }}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setQtyDirections(prev => ({ ...prev, [func.id]: 'down' }));
                              playRemoveSound();
                              updateFunctionQty(func.id, func.qty - 1);
                            }}
                            disabled={func.qty <= 1}
                            className={`w-10 h-10 flex items-center justify-center border border-gray-300 dark:border-[#3A3A3A] ${
                              func.qty <= 1
                                ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border-gray-200 dark:border-[#2A2A2A]'
                                : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white hover:bg-gray-50 dark:hover:bg-[#252525]'
                            }`}
                            style={{ borderRadius: '8px' }}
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
                          <span className="w-8 text-center">
                            <AnimatedNumber 
                              value={func.qty} 
                              direction={qtyDirections[func.id] || 'up'} 
                              className="text-black dark:text-white font-semibold text-base"
                            />
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (func.qty < 10) {
                                setQtyDirections(prev => ({ ...prev, [func.id]: 'up' }));
                                playAddSound();
                                updateFunctionQty(func.id, func.qty + 1);
                              }
                            }}
                            disabled={func.qty >= 10}
                            className={`w-10 h-10 flex items-center justify-center border border-gray-300 dark:border-[#3A3A3A] ${
                              func.qty >= 10
                                ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border-gray-200 dark:border-[#2A2A2A]'
                                : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white hover:bg-gray-50 dark:hover:bg-[#252525]'
                            }`}
                            style={{ borderRadius: '8px' }}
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
                    {/* Стоимость справа на ПК */}
                    <div className="text-lg font-semibold w-32 text-right hidden md:block text-black dark:text-white">
                      <AnimatedNumber value={formatPrice(func.priceRub * func.qty)} direction="up" />
                    </div>
                  </div>
                </motion.div>
                {/* Иконка мусорки на ПК (на мобилке удаление через свайп) - вне motion.div чтобы не масштабировалась */}
                <motion.button
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrashSound();
                    // Сбрасываем hoveredDeleteId перед удалением
                    setHoveredDeleteId(null);
                    removeFunction(func.id);
                  }}
                  onMouseEnter={() => setHoveredDeleteId(func.id)}
                  onMouseLeave={() => setHoveredDeleteId(null)}
                  className="hidden md:flex items-center justify-center relative z-10"
                  style={{ marginLeft: '20px', width: '16px', height: '16px' }}
                  animate={{
                    scale: hoveredDeleteId === func.id ? 1.15 : 1,
                    color: theme === 'dark' 
                      ? (hoveredDeleteId === func.id ? '#ef4444' : '#f87171') // Более яркие оттенки для темной темы
                      : (hoveredDeleteId === func.id ? '#dc2626' : '#fca5a5'), // Яркий красный при ховере, бледный в обычном состоянии
                  }}
                  transition={{
                    duration: 0.2,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                >
                  <AnimatePresence mode="wait">
                    {hoveredDeleteId === func.id ? (
                      <motion.div
                        key="cross"
                        initial={{ rotate: -90, opacity: 0 }}
                        animate={{ rotate: 0, opacity: 1 }}
                        exit={{ rotate: 90, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        style={{
                          position: 'absolute',
                          width: '16px',
                          height: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {/* Иконка крестика (hover) */}
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          style={{
                            strokeWidth: 2.5,
                          }}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="trash"
                        initial={{ rotate: 90, opacity: 0 }}
                        animate={{ rotate: 0, opacity: 1 }}
                        exit={{ rotate: -90, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        style={{
                          position: 'absolute',
                          width: '16px',
                          height: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {/* Иконка мусорки (default) */}
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          style={{
                            strokeWidth: 2,
                          }}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                          />
                        </svg>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
                {/* Иконка удаления на мобилке (скрыта, удаление через свайп) */}
              </motion.div>
              </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Настройки котировки */}
      <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] px-4 py-4 md:px-6 md:py-6">
        <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">Настройки котировки</h2>
        <div className="space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input
                type="checkbox"
                checked={currentProject.pricing.reserveEnabled}
                onChange={(e) =>
                  updatePricingSettings({ reserveEnabled: e.target.checked })
                }
                className="sr-only"
              />
              <motion.div
                className="relative w-5 h-5 flex items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  {/* Квадратик со stroke (по умолчанию) */}
                  {!currentProject.pricing.reserveEnabled && (
                    <motion.div
                      key="square"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ 
                        duration: 0.2,
                        ease: [0.4, 0, 0.2, 1]
                      }}
                      className="absolute inset-0 border-2 border-gray-300 dark:border-[#1A1A1A]"
                      style={{ borderRadius: '4px' }}
                    />
                  )}
                  
                  {/* Кружок с галочкой (при нажатии) */}
                  {currentProject.pricing.reserveEnabled && (
                    <motion.div
                      key="circle"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ 
                        duration: 0.2,
                        ease: [0.4, 0, 0.2, 1]
                      }}
                      className="absolute inset-0 bg-black dark:bg-white rounded-full flex items-center justify-center"
                    >
                      <motion.svg
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ 
                          delay: 0.1,
                          duration: 0.2,
                          ease: "easeOut"
                        }}
                        className="w-3 h-3 text-white dark:text-black"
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
                      </motion.svg>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
            <span className="text-black dark:text-white">Включить резерв 10%</span>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className="relative"
              onMouseEnter={() => setIsDiscountPercentHovered(true)}
              onMouseLeave={() => setIsDiscountPercentHovered(false)}
            >
              <label className="block text-sm font-medium mb-2 text-black dark:text-white">
                Скидка (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={currentProject.pricing.discountPercent}
                  onChange={(e) =>
                    updatePricingSettings({
                      discountPercent: Number(e.target.value),
                      discountRub: 0, // Сбрасываем рублевую скидку
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-black dark:text-white"
                  style={{
                    paddingRight: isDiscountPercentHovered ? '120px' : '16px',
                  }}
                />
                <AnimatePresence>
                  {isDiscountPercentHovered && (
                    <motion.div
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-2 top-0 bottom-0 flex items-center gap-1"
                    >
                      {[10, 20, 30].map((percent) => (
                        <button
                          key={percent}
                          type="button"
                          onClick={() =>
                            updatePricingSettings({
                              discountPercent: percent,
                              discountRub: 0,
                            })
                          }
                          className="px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-[#1A1A1A] hover:bg-gray-200 dark:hover:bg-[#252525] text-gray-700 dark:text-white rounded transition-colors flex items-center justify-center"
                          style={{ borderRadius: '6px', height: '24px' }}
                        >
                          {percent}%
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-black dark:text-white">
                Скидка (руб.)
              </label>
              <input
                type="number"
                min="0"
                value={currentProject.pricing.discountRub}
                onChange={(e) =>
                  updatePricingSettings({
                    discountRub: Number(e.target.value),
                    discountPercent: 0, // Сбрасываем процентную скидку
                  })
                }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Итоги */}
      <div 
        className="bg-white dark:bg-[#0A0A0A] rounded-lg border border-gray-200 dark:border-[#1A1A1A] px-4 py-4 md:px-6 md:py-6" 
        style={{ 
          fontFamily: '"Courier New", Courier, monospace',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05)',
        }}
      >
        <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">Итоги</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-black dark:text-white">
            <span>Подытог:</span>
            <span><AnimatedNumber value={formatPrice(currentProject.pricing.subtotal)} direction="up" /></span>
          </div>
          {currentProject.pricing.reserveEnabled && (
            <div className="flex justify-between text-gray-600 dark:text-gray-400">
              <span>Резерв ({currentProject.pricing.reservePercent}%):</span>
              <span>
                <AnimatedNumber value={formatPrice(currentProject.pricing.reserve || 0)} direction="up" />
              </span>
            </div>
          )}
          {(currentProject.pricing.discountPercent > 0 ||
            currentProject.pricing.discountRub > 0) && (
            <div className="flex justify-between text-green-600 dark:text-green-400">
              <span>Скидка:</span>
              <span>-<AnimatedNumber value={formatPrice(currentProject.pricing.discount || 0)} direction="up" /></span>
            </div>
          )}
          <div className="flex justify-between text-xl font-bold pt-4 border-t border-gray-200 dark:border-[#1A1A1A] text-black dark:text-white">
            <span>Итого:</span>
            <span><AnimatedNumber value={formatPrice(currentProject.pricing.total)} direction="up" /></span>
          </div>
        </div>
      </div>

          {/* Прикрепление файлов */}
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] px-4 py-4 md:px-6 md:py-6">
            <FileUpload />
          </div>

          {/* Дополнительные ссылки */}
          <div className="bg-white dark:bg-[#0A0A0A] shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-4 md:p-6" style={{ borderRadius: '18px' }}>
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  placeholder="Дополнительные ссылки"
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-[#1A1A1A] bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 md:flex-1"
                  style={{ borderRadius: '12px' }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && newLink.trim()) {
                      addLink(newLink.trim());
                      setNewLink('');
                    }
                  }}
                />
                <button
                  ref={addLinkButtonEffect.buttonRef}
                  onClick={() => {
                    if (newLink.trim()) {
                      addLink(newLink.trim());
                      setNewLink('');
                    }
                  }}
                  onMouseEnter={(e) => addLinkButtonEffect.handleMouseEnter(e)}
                  onMouseLeave={(e) => addLinkButtonEffect.handleMouseLeave(e)}
                  onMouseMove={addLinkButtonEffect.handleMouseMove}
                  onWheel={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50 overflow-hidden flex-shrink-0 flex items-center justify-center"
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '18px',
                    ...addLinkButtonEffect.getButtonStyle(),
                  }}
                >
                  <span className="relative z-10">+</span>
                </button>
              </div>
          {currentProject.attachments.links.length > 0 && (
            <AnimatePresence mode="popLayout">
              {currentProject.attachments.links.map((link, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 1, scale: 1, filter: 'blur(0px)', x: 0, y: 0, z: 0 }}
                  animate={{
                    x: hoveredDeleteLinkIndex === index ? [0, -1, 1, -1, 1, -0.5, 0.5, 0] : 0,
                    y: hoveredDeleteLinkIndex === index ? [0, 1, -1, 1, -1, 0.5, -0.5, 0] : 0,
                    z: hoveredDeleteLinkIndex === index ? [0, 0.5, -0.5, 0.5, -0.5, 0.25, -0.25, 0] : 0,
                  }}
                  exit={{
                    opacity: 0,
                    scale: [1, 1.1, 0.8, 0.3, 0],
                    filter: ['blur(0px)', 'blur(2px)', 'blur(4px)', 'blur(8px)', 'blur(12px)'],
                    x: [0, 10, -10, 20, -20, 0],
                    y: [0, -10, 10, -20, 20, 0],
                  }}
                  transition={{
                    x: {
                      duration: hoveredDeleteLinkIndex === index ? 0.5 : 0,
                      ease: 'linear',
                      repeat: hoveredDeleteLinkIndex === index ? Infinity : 0,
                    },
                    y: {
                      duration: hoveredDeleteLinkIndex === index ? 0.5 : 0,
                      ease: 'linear',
                      repeat: hoveredDeleteLinkIndex === index ? Infinity : 0,
                    },
                    z: {
                      duration: hoveredDeleteLinkIndex === index ? 0.5 : 0,
                      ease: 'linear',
                      repeat: hoveredDeleteLinkIndex === index ? Infinity : 0,
                    },
                    exit: {
                      duration: 0.6,
                      ease: [0.4, 0, 0.2, 1],
                      times: [0, 0.2, 0.4, 0.6, 0.8, 1],
                    },
                  }}
                      className="flex items-center justify-between bg-gray-50 dark:bg-[#111111] p-3"
                      style={{ borderRadius: '18px' }}
                >
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline flex-1 truncate"
                  >
                    {link}
                  </a>
                        <motion.button
                          onClick={() => {
                            playTrashSound();
                            removeLink(index);
                          }}
                          onMouseEnter={() => setHoveredDeleteLinkIndex(index)}
                          onMouseLeave={() => setHoveredDeleteLinkIndex(null)}
                          className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 ml-2"
                          whileHover={{ scale: 1.2 }}
                          whileTap={{ scale: 0 }}
                          transition={{
                            duration: 0.2,
                            ease: [0.4, 0, 0.2, 1],
                          }}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </motion.button>
                      </motion.div>
                    ))}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Отступ снизу для фиксированной навигации */}
      <div className="h-24 md:h-28"></div>
      
      {/* Фиксированная навигация */}
      <FixedNavigation
        showBack
        onBack={prevStep}
        onContinue={handleSend}
        continueLabel={isSending ? 'Отправка...' : 'Отправить'}
        continueDisabled={isSending || selectedFunctions.length === 0}
        hideCart
      />
    </div>
  );
}
