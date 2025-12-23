import { useProjectStore } from '@/store/useProjectStore';
import { formatPrice } from '@/utils/pricing';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AnimatedNumber } from './AnimatedNumber';
import { useEffect, useState } from 'react';
import { playButtonVibrateSound } from '@/utils/sounds';
import { useTheme } from '@/hooks/useTheme';
import Lottie from 'lottie-react';
import cartAnimation from '@/assets/cart.json';

interface FixedNavigationProps {
  onBack?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  showBack?: boolean;
  continueDisabled?: boolean;
  hideCart?: boolean;
}

export function FixedNavigation({
  onBack,
  onContinue,
  continueLabel = 'Продолжить',
  showBack = false,
  continueDisabled = false,
  hideCart = false,
}: FixedNavigationProps) {
  const { currentProject, currentStep } = useProjectStore();
  const { theme } = useTheme();
  
  const selectedCount = currentProject?.selectedFunctions.length || 0;
  const total = currentProject?.pricing.total || 0;
  const hasItems = selectedCount > 0;
  const continueButtonEffect = useHoverRadialEffect(!continueDisabled);
  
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
  
  // Скрываем корзину, если это страница успеха
  const shouldHideCart = hideCart || hasSuccessPageElement;

  return (
    <div className="fixed left-0 right-0 bottom-4 z-50" style={{ margin: 0, padding: 0 }}>
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between">
        {/* Левая часть: Корзина и стоимость - показываем на мобилке для шага 3, на ПК всегда если есть элементы */}
        <div className="flex items-center gap-2">
          {!shouldHideCart && currentProject && (
            <div className={`flex items-center gap-4 md:gap-6 ${currentStep === 3 ? 'hidden md:flex' : hasItems ? 'flex' : 'hidden'}`}>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 md:w-6 md:h-6">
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
                <span className="text-sm md:text-base font-medium text-black dark:text-white">
                  <AnimatedNumber value={selectedCount} direction="up" /> {selectedCount === 1 ? 'функция' : selectedCount < 5 ? 'функции' : 'функций'}
                </span>
              </div>
              <div className="text-sm md:text-base font-semibold text-black dark:text-white">
                Итого: <AnimatedNumber value={formatPrice(total)} direction="up" />
              </div>
            </div>
          )}
        </div>

        {/* Кнопки навигации */}
        <div className="flex items-center gap-2 ml-auto" style={{ margin: 0, padding: 0 }}>
        {showBack && onBack && (
          <button
            onClick={() => {
              playButtonVibrateSound();
              onBack();
            }}
            onMouseEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="px-4 py-2 md:px-6 md:py-3 border border-gray-300 dark:border-[#1A1A1A] font-medium hover:bg-gray-50 dark:hover:bg-[#111111] transition-colors text-sm md:text-base bg-white dark:bg-[#0A0A0A] text-black dark:text-white"
            style={{
              borderRadius: '12px',
              overscrollBehavior: 'none',
              touchAction: 'none',
              minHeight: '44px',
              margin: 0,
              padding: '0.5rem 1rem',
            }}
          >
            Назад
          </button>
        )}
        {onContinue && (
          <button
            ref={continueButtonEffect.buttonRef}
            onClick={() => {
              if (!continueDisabled) {
                playButtonVibrateSound();
                onContinue();
              }
            }}
            disabled={continueDisabled}
            onMouseEnter={(e) => continueButtonEffect.handleMouseEnter(e)}
            onMouseLeave={(e) => continueButtonEffect.handleMouseLeave(e)}
            onMouseMove={continueButtonEffect.handleMouseMove}
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`
              px-4 py-2 md:px-6 md:py-3 font-medium transition-colors text-sm md:text-base overflow-hidden
              w-[145px] md:w-[145px]
              ${
                continueDisabled
                  ? 'bg-gray-100 dark:bg-[#0A0A0A] text-gray-300 dark:text-gray-600 cursor-not-allowed'
                  : 'bg-black dark:bg-white text-white dark:text-black font-semibold'
              }
            `}
            style={{
              borderRadius: '12px',
              minHeight: '44px',
              margin: 0,
              padding: '0.5rem 1rem',
              ...(continueDisabled ? {} : {
                ...continueButtonEffect.getButtonStyle(),
                backgroundColor: theme === 'dark' ? '#FFFFFF' : '#000000',
                color: theme === 'dark' ? '#000000' : '#FFFFFF',
                background: theme === 'dark' ? '#FFFFFF' : '#000000',
              }),
            }}
          >
            {currentStep === 3 ? (
              <>
                <span className="relative z-10 flex items-center gap-2 md:hidden">
                  <svg
                    className={`w-5 h-5 ${theme === 'dark' ? 'text-black' : 'text-white'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                  <AnimatedNumber value={formatPrice(total)} direction="up" />
                </span>
                <span className="relative z-10 hidden md:inline">{continueLabel}</span>
              </>
            ) : (
              <span className="relative z-10">{continueLabel}</span>
            )}
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
