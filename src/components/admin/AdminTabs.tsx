import { useNavigate, useLocation } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { useAdminTheme } from '@/hooks/admin/useAdminTheme';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Lottie from 'lottie-react';
import { playDirectionSelectSound } from '@/utils/sounds';

interface AdminTabsProps {
  /** Один общий callback (только создать функцию) */
  onCreate?: () => void;
  /** Если заданы оба — по кнопке «Создать» открывается меню: функция или тариф */
  onCreateFunction?: () => void;
  onCreateTariff?: () => void;
}

export function AdminTabs({ onCreate, onCreateFunction, onCreateTariff }: AdminTabsProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAdminStore();
  const { theme, toggleTheme } = useAdminTheme();
  const tabs = [
    { id: 'projects', path: '/admin/projects', label: 'Проекты' },
    { id: 'kp', path: '/admin/quotes', label: 'КП' },
    { id: 'functions', path: '/admin/functions', label: 'Функции' },
    { id: 'training', path: '/admin/training-data', label: 'Обучение' },
    { id: 'auto-collect', path: '/admin/auto-collect', label: 'Автосбор данных' },
  ];

  const currentTab = tabs.find(tab => location.pathname.startsWith(tab.path))?.path || tabs[0].path;
  const activeId = tabs.find(tab => tab.path === currentTab)?.id || tabs[0].id;

  const spring = { 
    type: 'spring', 
    stiffness: 260, 
    damping: 28, 
    mass: 1.2 
  };

  // Отслеживание скролла для плавного расширения подложки
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      // Проверяем блок фильтров (для проектов и функций)
      const filtersBlock = document.querySelector('[data-admin-filters]');
      // Проверяем блок этапов (для автосбора данных)
      const stagesBlock = document.querySelector('[data-admin-stages]');
      
      const targetBlock = filtersBlock || stagesBlock;
      if (!targetBlock) {
        setScrollProgress(0);
        return;
      }
      
      // Определяем, какая страница активна, чтобы применить правильные настройки
      const isAutoCollect = location.pathname.includes('/admin/auto-collect');
      
      const targetRect = targetBlock.getBoundingClientRect();
      const headerHeight = 80; // Высота AdminTabs
      const distanceToTarget = targetRect.top - headerHeight;
      
      // Для автосбора данных нужен больший блюр, для остальных - меньше, чтобы не перекрывать заголовок
      const maxDistance = isAutoCollect ? 200 : 120;
      
      // Прогресс от 0 до 1: 0 = далеко, 1 = соединены
      const progress = Math.max(0, Math.min(1, 1 - (distanceToTarget / maxDistance)));
      setScrollProgress(progress);
    };
    
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Вызываем сразу для начального состояния
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  // Вычисляем высоту подложки в зависимости от прогресса скролла
  // Для автосбора данных нужен больший блюр, для остальных - меньше
  const isAutoCollect = location.pathname.includes('/admin/auto-collect');
  const maxExtension = isAutoCollect ? 200 : 120; // Для автосбора - 200px, для остальных - 120px
  const easedProgress = scrollProgress < 0.5 
    ? 2 * scrollProgress * scrollProgress 
    : 1 - Math.pow(-2 * scrollProgress + 2, 2) / 2;
  const overlayHeight = 80 + (easedProgress * maxExtension); // От 80px до 200px (автосбор) или 200px (остальные)

  return (
    <>
      {/* Подложка с размытием — z-[15] выше скролла, но контент под ней (заголовок, категории) рисуется с z-[25] */}
      <div
        className="fixed top-0 left-0 right-0 z-[15] hidden md:block pointer-events-none"
        style={{
          height: `${overlayHeight}px`,
          left: '2px',
          right: '2px',
          backdropFilter: 'blur(30px) saturate(200%)',
          WebkitBackdropFilter: 'blur(30px) saturate(200%)',
          maskImage: 'linear-gradient(to bottom, black 0%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          transition: 'height 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
      <div
        className="fixed top-0 left-0 right-0 z-50"
        style={{
          minHeight: '80px',
        }}
      >
      <div 
        className="relative z-10"
      >
        <div className="max-w-7xl mx-auto p-6 flex items-center gap-4">
        <LayoutGroup>
          <motion.div 
            layout
            className="relative flex gap-2 bg-white dark:bg-[#0A0A0A] p-1 border border-gray-200 dark:border-[#1A1A1A]"
            style={{ borderRadius: '10px' }}
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeId;

              return (
                <motion.button
                  key={tab.id}
                  layout
                  type="button"
                  onClick={() => {
                    playDirectionSelectSound();
                    navigate(tab.path);
                  }}
                  className="relative px-4 py-2 text-sm font-medium transition-colors z-10"
                  style={{
                    color: isActive
                      ? (theme === 'dark' ? 'white' : 'white')
                      : (theme === 'dark' ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.7)'),
                  }}
                >
                  {/* Active indicator - перетекает между вкладками */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      layout
                      transition={spring}
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: theme === 'dark' ? '#2A2A2A' : '#1F2937',
                        borderRadius: '10px',
                      }}
                    />
                  )}

                  {/* Label поверх */}
                  <span className="relative" style={{ zIndex: 1 }}>
                    {tab.label}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        </LayoutGroup>
        {(onCreate || (onCreateFunction && onCreateTariff)) && (
          <StarButton
            onCreate={onCreate}
            onCreateFunction={onCreateFunction}
            onCreateTariff={onCreateTariff}
          />
        )}
        <div className="flex items-center gap-4 ml-auto">
          {/* Тумблер переключения темы — выравнивание как в клиентской части */}
          <motion.button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              playDirectionSelectSound();
              toggleTheme();
            }}
            className="w-8 h-8 md:w-9 md:h-9 flex items-center justify-center relative overflow-hidden flex-shrink-0 self-center rounded-lg"
            style={{
              borderRadius: '10px',
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label={theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Темная тема'}
            type="button"
          >
            {/* Анимированный фон с градиентом */}
            <motion.div
              className="absolute inset-0"
              animate={{
                background: theme === 'dark'
                  ? 'linear-gradient(135deg, #FCD34D 0%, #FBBF24 50%, #F59E0B 100%)'
                  : 'linear-gradient(135deg, #FFFFFF 0%, #F3F4F6 50%, #E5E7EB 100%)',
                boxShadow: theme === 'dark'
                  ? '0 0 20px rgba(251, 191, 36, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 1px 3px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
              }}
              transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
              style={{ borderRadius: '10px' }}
            />
            
            {/* Эффект свечения/пульсации */}
            <motion.div
              className="absolute inset-0"
              animate={{
                opacity: [0.3, 0.6, 0.3],
                scale: [1, 1.1, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                background: theme === 'dark'
                  ? 'radial-gradient(circle, rgba(251, 191, 36, 0.3) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%)',
                borderRadius: '10px',
              }}
            />
            
            {/* Иконка — статичная, без анимации */}
            <div className="relative z-10 flex items-center justify-center w-5 h-5">
              {theme === 'dark' ? (
                <svg
                  className="w-5 h-5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </div>
          </motion.button>
          <motion.button
            onClick={() => {
              playDirectionSelectSound();
              logout();
            }}
            className="px-4 py-2 border font-medium relative overflow-hidden"
            style={{ 
              borderRadius: '10px',
              borderColor: 'transparent',
            }}
            whileHover={{
              backgroundColor: theme === 'dark' ? '#7F1D1D' : '#DC2626',
              borderColor: theme === 'dark' ? '#991B1B' : '#B91C1C',
              color: 'white',
            }}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            initial={{
              backgroundColor: theme === 'dark' ? '#0A0A0A' : 'white',
              borderColor: theme === 'dark' ? '#1A1A1A' : '#D1D5DB',
              color: theme === 'dark' ? 'white' : '#111827',
            }}
            animate={{
              backgroundColor: theme === 'dark' ? '#0A0A0A' : 'white',
              borderColor: theme === 'dark' ? '#1A1A1A' : '#D1D5DB',
              color: theme === 'dark' ? 'white' : '#111827',
            }}
          >
            {/* Анимированный фон при ховере */}
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 0, opacity: 0 }}
              whileHover={{ 
                scale: 1, 
                opacity: 1,
                background: theme === 'dark' 
                  ? 'radial-gradient(circle at center, rgba(127, 29, 29, 0.8) 0%, rgba(153, 27, 27, 0.6) 100%)'
                  : 'radial-gradient(circle at center, rgba(220, 38, 38, 0.8) 0%, rgba(185, 28, 28, 0.6) 100%)',
              }}
              transition={{ duration: 0.3 }}
              style={{ borderRadius: '10px' }}
            />
            
            {/* Эффект волны при ховере */}
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 0, opacity: 0.5 }}
              whileHover={{ 
                scale: [1, 1.2, 1],
                opacity: [0.5, 0, 0.5],
              }}
              transition={{ 
                duration: 1.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
                borderRadius: '10px',
              }}
            />
            
            <span className="relative z-10 flex items-center gap-2">
              <motion.svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                initial={{ x: 0, rotate: 0 }}
                whileHover={{ 
                  x: -4,
                  rotate: [-10, 10, -10, 0],
                }}
                transition={{ 
                  duration: 0.5,
                  x: { duration: 0.3 },
                  rotate: { duration: 0.5, repeat: Infinity, repeatDelay: 0.5 },
                }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </motion.svg>
              <motion.span
                initial={{ x: 0 }}
                whileHover={{ x: -2 }}
                transition={{ duration: 0.3 }}
              >
                Выйти
              </motion.span>
            </span>
          </motion.button>
        </div>
        </div>
      </div>
      </div>
    </>
  );
}

interface StarButtonProps {
  onCreate?: () => void;
  onCreateFunction?: () => void;
  onCreateTariff?: () => void;
}

function StarButton({ onCreate, onCreateFunction, onCreateTariff }: StarButtonProps) {
  const { theme } = useAdminTheme();
  const [defaultStars, setDefaultStars] = useState<Array<{ id: string; angle: number; distance: number; startX: number; startY: number }>>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const defaultStarsIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number; clientX: number; clientY: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuPositionRef = useRef({ top: 0, left: 0, width: 0, menuWidth: 180 });

  const [isHovered, setIsHovered] = useState(false);

  const hasCreateMenu = Boolean(onCreateFunction && onCreateTariff);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      setMenuOpen(false);
    };
    const t = setTimeout(() => document.addEventListener('click', handler), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('click', handler);
    };
  }, [menuOpen]);

  // Аккуратный эффект по умолчанию - редкие звездочки
  useEffect(() => {
    if (isHovered && mousePosition) {
      // При ховере - непрерывный поток звездочек от курсора
      const createHoverStar = () => {
        // Полностью хаотичный угол - полный круг без ограничений
        const angle = Math.random() * Math.PI * 2;
        
        // Уменьшенное расстояние - от 20 до 50px
        const distance = 20 + Math.random() * 30;
        
        // Широкая область появления - случайное смещение от курсора на 15-25px
        const spawnRadius = 15 + Math.random() * 10;
        const spawnAngle = Math.random() * Math.PI * 2;
        const offsetX = Math.cos(spawnAngle) * spawnRadius;
        const offsetY = Math.sin(spawnAngle) * spawnRadius;
        
        const newStar = {
          id: `hover-continuous-${Date.now()}-${Math.random()}`,
          angle,
          distance,
          startX: mousePosition.clientX + offsetX,
          startY: mousePosition.clientY + offsetY,
        };
        
        setDefaultStars(prev => [...prev, newStar]);
        
        // Удаляем звездочку после анимации
        setTimeout(() => {
          setDefaultStars(prev => prev.filter(s => s.id !== newStar.id));
        }, 2000);
      };

      // Создаем звездочки - каждые 120-200ms при ховере (меньше по количеству)
      const interval = setInterval(() => {
        if (mousePosition) {
          createHoverStar();
        }
      }, 120 + Math.random() * 80);

      return () => clearInterval(interval);
    } else if (!isHovered && buttonRef.current) {
      // По умолчанию - редкие звездочки от центра кнопки
      const createDefaultStar = () => {
        if (!buttonRef.current) return;
        
        const rect = buttonRef.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // Полностью хаотичный угол - полный круг
        const angle = Math.random() * Math.PI * 2;
        
        // Уменьшенное расстояние
        const distance = 20 + Math.random() * 30;
        
        const newStar = {
          id: `default-${Date.now()}-${Math.random()}`,
          angle,
          distance,
          startX: centerX,
          startY: centerY,
        };
        
        setDefaultStars(prev => [...prev, newStar]);
        
        // Удаляем звездочку после анимации
        setTimeout(() => {
          setDefaultStars(prev => prev.filter(s => s.id !== newStar.id));
        }, 2000);
      };

      // Создаем звездочку каждые 2-4 секунды
      const scheduleNext = () => {
        const delay = 2000 + Math.random() * 2000; // 2-4 секунды
        defaultStarsIntervalRef.current = setTimeout(() => {
          createDefaultStar();
          scheduleNext();
        }, delay);
      };

      scheduleNext();

      return () => {
        if (defaultStarsIntervalRef.current) {
          clearTimeout(defaultStarsIntervalRef.current);
        }
      };
    }
  }, [isHovered, mousePosition]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement | HTMLButtonElement>) => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setMousePosition(null);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    playDirectionSelectSound();
    if (hasCreateMenu) {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const menuWidth = Math.max(rect.width, 180);
        menuPositionRef.current = {
          top: rect.bottom + 8,
          left: rect.left + rect.width / 2 - menuWidth / 2,
          width: rect.width,
          menuWidth,
        };
      }
      setMenuOpen((prev) => !prev);
    } else if (onCreate) {
      onCreate();
    }
  };

  const onSelectFunction = () => {
    playDirectionSelectSound();
    setMenuOpen(false);
    onCreateFunction?.();
  };

  const onSelectTariff = () => {
    playDirectionSelectSound();
    setMenuOpen(false);
    onCreateTariff?.();
  };

  return (
    <button
      type="button"
      ref={buttonRef}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      className="relative inline-block cursor-pointer border-0 bg-transparent p-0 text-left"
      style={{ zIndex: 20 }}
      aria-label="Создать функцию или тариф"
    >
      <motion.div
        className="flex items-center gap-2 font-medium text-sm relative overflow-visible group pointer-events-none"
            style={{
              padding: 'calc(0.5rem + 2px) calc(1rem + 2px)',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(30, 30, 35, 0.95) 0%, rgba(20, 20, 25, 0.98) 50%, rgba(15, 15, 20, 0.95) 100%)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              boxShadow: `
                0 0 20px rgba(100, 100, 120, 0.4),
                0 0 40px rgba(80, 80, 100, 0.3),
                0 0 60px rgba(60, 60, 80, 0.2),
                0 4px 16px rgba(0, 0, 0, 0.4),
                inset 0 1px 0 rgba(255, 255, 255, 0.1),
                inset 0 -1px 0 rgba(0, 0, 0, 0.3)
              `,
              border: '1px solid rgba(150, 150, 170, 0.2)',
              color: 'rgba(255, 255, 255, 0.95)',
            }}
            whileHover={{
              scale: 1.02,
              boxShadow: `
                0 0 30px rgba(120, 120, 140, 0.6),
                0 0 60px rgba(100, 100, 120, 0.4),
                0 0 90px rgba(80, 80, 100, 0.3),
                0 6px 24px rgba(0, 0, 0, 0.5),
                inset 0 1px 0 rgba(255, 255, 255, 0.15),
                inset 0 -1px 0 rgba(0, 0, 0, 0.4)
              `,
            }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            {/* Звездный эффект - блестящие точки (pointer-events: none чтобы клик шёл на кнопку) */}
            <div 
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                backgroundImage: `
                  radial-gradient(circle at 20% 30%, rgba(255, 255, 255, 0.8) 1px, transparent 1px),
                  radial-gradient(circle at 80% 70%, rgba(255, 255, 255, 0.6) 1px, transparent 1px),
                  radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.4) 1px, transparent 1px),
                  radial-gradient(circle at 10% 80%, rgba(255, 255, 255, 0.5) 1px, transparent 1px),
                  radial-gradient(circle at 90% 20%, rgba(255, 255, 255, 0.7) 1px, transparent 1px)
                `,
                backgroundSize: '100% 100%',
                backgroundPosition: '0 0',
                animation: 'sparkle 3s ease-in-out infinite',
              }}
            />
            
            {/* Градиентный блеск поверх */}
            <div 
              className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity duration-300 pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.1) 50%, transparent 100%)',
                backgroundSize: '200% 200%',
                animation: 'shimmer 2s ease-in-out infinite',
              }}
            />
            
            {/* Liquid glass эффект - блики */}
            <div 
              className="absolute top-0 left-0 w-full h-1/2 opacity-10 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.3) 0%, transparent 100%)',
                borderRadius: '10px 10px 0 0',
              }}
            />
            
            <svg 
              className="w-5 h-5 relative z-10" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.3))' }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="relative z-10" style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}>Создать</span>
            {hasCreateMenu && (
              <svg className="w-4 h-4 relative z-10 ml-0.5 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
            
            <style>{`
              @keyframes sparkle {
                0%, 100% { opacity: 0.2; transform: scale(1); }
                50% { opacity: 0.4; transform: scale(1.1); }
              }
              @keyframes shimmer {
                0% { background-position: -200% 0; }
                100% { background-position: 200% 0; }
              }
            `}</style>
          </motion.div>

          {menuOpen && hasCreateMenu && typeof document !== 'undefined' && createPortal(
            <div
              ref={menuRef}
              className="create-menu fixed p-1.5 rounded-xl shadow-lg border border-gray-200 dark:border-[#333] bg-white dark:bg-[#1A1A1A]"
              style={{
                top: menuPositionRef.current.top,
                left: menuPositionRef.current.left,
                width: menuPositionRef.current.menuWidth || 180,
                minWidth: 180,
                zIndex: 2147483647,
              }}
            >
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectFunction();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#252525] rounded-[18px] transition-colors whitespace-nowrap"
                >
                  <svg className="w-4 h-4 flex-shrink-0 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                  </svg>
                  Создать функцию
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectTariff();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#252525] rounded-[18px] transition-colors whitespace-nowrap"
                >
                  <svg className="w-4 h-4 flex-shrink-0 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  Создать тариф
                </button>
            </div>,
            document.body
          )}

          {/* Звездочки — рендерим в body через портал, чтобы position:fixed работал относительно viewport, а не предков с transform */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {defaultStars.map((star) => {
                const x = Math.cos(star.angle) * star.distance;
                const y = Math.sin(star.angle) * star.distance;
                return (
                  <motion.div
                    key={star.id}
                    initial={{ opacity: 1, scale: 0.8, x: 0, y: 0 }}
                    animate={{ opacity: [1, 0.5, 0], scale: 0.3, x, y }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: 2.0,
                      times: [0, 0.3, 1],
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    style={{
                      position: 'fixed',
                      top: star.startY,
                      left: star.startX,
                      pointerEvents: 'none',
                      zIndex: 1000,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 51 53"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      style={{
                        filter: theme === 'dark'
                          ? 'drop-shadow(0 0 4px rgba(200, 200, 200, 0.6))'
                          : 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.8))',
                      }}
                    >
                      <path
                        d="M21.9336 2.73678C23.0584 -0.245593 27.0946 -0.245591 28.2194 2.73678L33.1384 15.7795C33.4819 16.69 34.1711 17.4108 35.0418 17.7699L47.5141 22.9138C50.3661 24.0901 50.3661 28.3108 47.5141 29.4871L35.0418 34.631C34.1711 34.9901 33.4819 35.7109 33.1384 36.6214L28.2194 49.6641C27.0946 52.6465 23.0584 52.6465 21.9336 49.6641L17.0146 36.6214C16.6712 35.7109 15.982 34.9901 15.1113 34.631L2.63896 29.4871C-0.212987 28.3108 -0.212986 24.0901 2.63896 22.9138L15.1113 17.7699C15.982 17.4108 16.6712 16.69 17.0146 15.7795L21.9336 2.73678Z"
                        fill={theme === 'dark' ? '#C8C8C8' : 'white'}
                        stroke={theme === 'dark' ? '#C8C8C8' : 'white'}
                        strokeWidth="0.5"
                      />
                    </svg>
                  </motion.div>
                );
              })}
            </AnimatePresence>,
            document.body
          )}
    </button>
  );
}