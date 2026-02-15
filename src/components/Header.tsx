import { Link, useLocation } from 'react-router-dom';
import { useProjectStore } from '@/store/useProjectStore';
import { formatPrice } from '@/utils/pricing';
import { StepsIndicator } from './StepsIndicator';
import { AnimatedNumber } from './AnimatedNumber';
import Lottie from 'lottie-react';
import cartAnimation from '@/assets/cart.json';
import { useEffect, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';

export function Header() {
  const { currentProject, currentStep } = useProjectStore();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  
  const hasPackage = !!currentProject?.selectedPackageId;
  const functionsCount = currentProject?.selectedFunctions.length || 0;
  const total = currentProject?.pricing.subtotal ?? currentProject?.pricing.total ?? 0;
  // Текст корзины: «Пакет + N функций», «Пакет» или «N функций»
  const cartLabel =
    hasPackage && functionsCount > 0
      ? `Пакет + ${functionsCount} ${functionsCount === 1 ? 'функция' : functionsCount < 5 ? 'функции' : 'функций'}`
      : hasPackage
        ? 'Пакет'
        : functionsCount === 1
          ? '1 функция'
          : functionsCount < 5
            ? `${functionsCount} функции`
            : `${functionsCount} функций`;
  
  // Проверяем, есть ли страница успеха в DOM
  const [hasSuccessPageElement, setHasSuccessPageElement] = useState(false);

  useEffect(() => {
    if (currentStep === 4) {
      const checkSuccessPage = () => {
        const element = document.querySelector('.success-check-glow');
        setHasSuccessPageElement(!!element);
      };
      checkSuccessPage();
      const interval = setInterval(checkSuccessPage, 100);
      return () => clearInterval(interval);
    } else {
      setHasSuccessPageElement(false);
    }
  }, [currentStep]);

  // Показывать корзину только на шагах 3, 4, но не на странице успеха
  const showCart = currentStep > 2 && currentStep < 5 && !hasSuccessPageElement;
  const isClientPage = location.pathname.startsWith('/quote');

  // Как в админке: блюр расширяется при скролле и соединяется с блоком категорий
  const [scrollProgress, setScrollProgress] = useState(0);
  useEffect(() => {
    if (!isClientPage) return;
    const handleScroll = () => {
      const filterButtons = document.querySelector('[data-filter-buttons]');
      if (!filterButtons) {
        setScrollProgress(0);
        return;
      }
      const rect = filterButtons.getBoundingClientRect();
      const headerHeight = 64;
      const distance = rect.top - headerHeight;
      const maxDistance = 120;
      const progress = Math.max(0, Math.min(1, 1 - distance / maxDistance));
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isClientPage]);

  const maxExtension = 120;
  const easedProgress = scrollProgress < 0.5
    ? 2 * scrollProgress * scrollProgress
    : 1 - Math.pow(-2 * scrollProgress + 2, 2) / 2;
  const overlayHeight = 64 + easedProgress * maxExtension;

  return (
    <>
      {/* Один цельный блюр от шапки до категорий: без цветного градиента, нейтральный тон */}
      <div
        className="fixed left-0 right-0 top-0 pointer-events-none hidden md:block"
        style={{
          height: `${overlayHeight}px`,
          zIndex: 40,
          left: '2px',
          right: '2px',
          backdropFilter: 'blur(30px) saturate(200%)',
          WebkitBackdropFilter: 'blur(30px) saturate(200%)',
          background: theme === 'dark'
            ? 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.25) 70%, transparent 100%)'
            : 'linear-gradient(to bottom, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.3) 70%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, black 0%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
          transition: 'height 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        aria-hidden
      />
      <header
        className="fixed left-0 right-0 z-50"
        style={{
          top: 0,
          minHeight: '64px',
          paddingTop: 0,
          marginTop: 0,
          display: 'flex',
          alignItems: 'center',
        }}
      >
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between w-full relative z-10">
        {/* Единая таблетка для логотипа и индикатора шагов на мобилке, только логотип на ПК */}
        <div
          className="w-full md:w-auto py-2 md:py-3 rounded-full flex items-center gap-3 md:gap-6 justify-between md:justify-start header-tablet"
          style={{
            backgroundColor: theme === 'dark' 
              ? 'rgba(0, 0, 0, 0.7)' 
              : 'rgba(255, 255, 255, 0.7)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            paddingLeft: 0,
            paddingRight: '22px',
          }}
        >
          {/* Логотип Avalin */}
          <Link 
            to="/" 
            className={`font-bold text-xl md:text-2xl whitespace-nowrap transition-colors ${
              theme === 'dark' ? 'text-white' : 'text-black'
            }`}
        >
          Avalin
        </Link>
        
          {/* Тумблер переключения темы */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleTheme();
            }}
            className={`w-8 h-8 md:w-9 md:h-9 rounded-lg flex items-center justify-center transition-all duration-500 ease-in-out ${
              theme === 'dark'
                ? 'bg-yellow-400 hover:bg-yellow-500 text-gray-900'
                : 'bg-white hover:bg-gray-100 text-yellow-500 border border-gray-200 shadow-sm'
            }`}
            style={{
              transform: 'scale(1)',
              transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            aria-label={theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Темная тема'}
            type="button"
          >
            <div className="relative w-5 h-5">
              <svg 
                className={`w-5 h-5 absolute inset-0 transition-all duration-500 ease-in-out ${
                  theme === 'dark' 
                    ? 'opacity-0 rotate-90 scale-0' 
                    : 'opacity-100 rotate-0 scale-100'
                }`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
              <svg 
                className={`w-5 h-5 absolute inset-0 transition-all duration-500 ease-in-out ${
                  theme === 'dark' 
                    ? 'opacity-100 rotate-0 scale-100' 
                    : 'opacity-0 -rotate-90 scale-0'
                }`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </button>
          
          {/* Индикатор шагов справа на мобилке (только на клиентских страницах) */}
          {isClientPage && (
            <div className="md:hidden">
              <StepsIndicator />
            </div>
          )}
        </div>
        
        {/* Индикатор шагов по центру на десктопе (только на клиентских страницах) */}
        {isClientPage && (
          <div 
            className="absolute left-1/2 -translate-x-1/2 hidden md:block px-6 py-3 rounded-full"
            style={{
              backgroundColor: 'transparent',
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none',
            }}
          >
            <StepsIndicator />
          </div>
        )}
        
        {/* Pill-контейнер для корзины и стоимости - показывается только на шагах 3, 4, скрыт на мобилке для шагов 3 и 4 */}
        {currentProject && showCart && (
          <div className="p-6 -m-6">
          <div 
              className={`px-4 py-2 md:px-6 md:py-3 rounded-full hidden md:flex items-center gap-2 md:gap-3 ml-auto header-cart`}
            style={{
                backgroundColor: theme === 'dark' 
                  ? 'rgba(31, 41, 55, 0.7)' 
                  : 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              minWidth: '280px',
            }}
          >
            <div className="w-8 h-8 md:w-10 md:h-10 flex-shrink-0">
              <Lottie
                animationData={cartAnimation}
                loop={true}
                  style={{ 
                    width: '100%', 
                    height: '100%',
                    filter: theme === 'dark' ? 'invert(1)' : 'none',
                  }}
              />
            </div>
              <span className={`text-sm md:text-base font-medium transition-colors flex-shrink-0 ${
                theme === 'dark' ? 'text-white' : 'text-black'
              }`} style={{ minWidth: '11.5rem' }}>
                {cartLabel}
            </span>
              <span className={`text-sm md:text-base font-semibold transition-colors tabular-nums ${
                theme === 'dark' ? 'text-white' : 'text-black'
              }`} style={{ minWidth: '10rem', fontVariantNumeric: 'tabular-nums' }}>
                Итого: <AnimatedNumber value={formatPrice(total)} direction="up" />
            </span>
            </div>
          </div>
        )}
      </div>
      </header>
    </>
  );
}
