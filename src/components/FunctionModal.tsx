import { useState, useEffect } from 'react';
import type { FunctionItem } from '@/types';
import { formatPrice } from '@/utils/pricing';
import { useProjectStore } from '@/store/useProjectStore';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AnimatedNumber } from './AnimatedNumber';
import { playAddSound, playRemoveSound } from '@/utils/sounds';

interface FunctionModalProps {
  functionItem: FunctionItem;
  onClose: () => void;
}

export function FunctionModal({ functionItem, onClose }: FunctionModalProps) {
  const { addFunctionWithQty, currentProject } = useProjectStore();
  const [quantity, setQuantity] = useState(2);
  const [animationDirection, setAnimationDirection] = useState<'up' | 'down'>('up');
  const addButtonEffect = useHoverRadialEffect();
  
  const existingItem = currentProject?.selectedFunctions.find(
    (f) => f.functionId === functionItem.id
  );
  const isInCart = !!existingItem;
  
  // Можно добавлять любые карточки без ограничений
  const canAddNewItem = true;

  // Закрытие модального окна по Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const handleAdd = () => {
    if (quantity >= 2 && quantity <= 10) {
      // Проверяем, можно ли добавить новый товар
      if (!canAddNewItem) {
        return; // Не добавляем, если уже 10 товаров в корзине
      }
      playAddSound();
      addFunctionWithQty(functionItem.id, quantity);
      onClose();
    }
  };

  const handleQuantityChange = (newQty: number) => {
    if (newQty >= 2 && newQty <= 10) {
      // Определяем направление анимации и воспроизводим звук
      if (newQty > quantity) {
        setAnimationDirection('up');
        playAddSound();
      } else if (newQty < quantity) {
        setAnimationDirection('down');
        playRemoveSound();
      }
      setQuantity(newQty);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/30 flex items-center justify-center p-4"
      style={{ 
        zIndex: 99999999,
        backdropFilter: 'blur(40px) saturate(180%)',
        WebkitBackdropFilter: 'blur(40px) saturate(180%)',
      }}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0A0A0A] max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        style={{ borderRadius: '10px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Превью */}
        {functionItem.previewMedia && (
          <div className="aspect-video bg-gray-100 dark:bg-[#111111]">
            <img
              src={functionItem.previewMedia}
              alt={functionItem.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Контент */}
        <div className="p-6" style={{ padding: 'calc(1.5rem + 2px)' }}>
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-2xl font-bold text-black dark:text-white">{functionItem.title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400"
            >
              <svg
                className="w-6 h-6"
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
            </button>
          </div>

          <p className="text-gray-600 dark:text-gray-400 mb-6">{functionItem.fullDescription}</p>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold text-black dark:text-white">
                <AnimatedNumber 
                  value={formatPrice(functionItem.priceRub * quantity)} 
                  direction={animationDirection}
                />
              </div>
              {isInCart && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  В корзине: <AnimatedNumber value={existingItem?.qty || 0} direction="up" /> шт.
                </div>
              )}
            </div>
            
            {!isInCart && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Количество:
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleQuantityChange(quantity - 1)}
                      disabled={quantity <= 2}
                      className={`
                        w-10 h-10 flex items-center justify-center font-medium transition-all
                        ${quantity <= 2 
                          ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border border-gray-200 dark:border-[#2A2A2A]' 
                          : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white border border-gray-300 dark:border-[#3A3A3A] hover:bg-gray-50 dark:hover:bg-[#252525]'
                        }
                      `}
                      style={{
                        borderRadius: '8px',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.1s ease-out',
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
                    <div className="w-16 text-center text-lg font-semibold border border-gray-300 dark:border-[#1A1A1A] bg-white dark:bg-[#0A0A0A] text-black dark:text-white rounded-lg py-1 relative overflow-hidden flex items-center justify-center">
                      <AnimatedNumber 
                        value={quantity}
                        direction={animationDirection}
                        style={{ 
                          lineHeight: '1',
                        }}
                      />
                      <input
                        type="number"
                        min="2"
                        max="10"
                        value={quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 2;
                          handleQuantityChange(Math.max(2, Math.min(10, val)));
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                    <button
                      onClick={() => handleQuantityChange(quantity + 1)}
                      disabled={quantity >= 10}
                      className={`
                        w-10 h-10 flex items-center justify-center font-medium transition-all
                        ${quantity >= 10 
                          ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border border-gray-200 dark:border-[#2A2A2A]' 
                          : 'bg-white dark:bg-[#1A1A1A] text-black dark:text-white border border-gray-300 dark:border-[#3A3A3A] hover:bg-gray-50 dark:hover:bg-[#252525]'
                        }
                      `}
                      style={{
                        borderRadius: '8px',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.1s ease-out',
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
                <button
                  ref={addButtonEffect.buttonRef}
                  onClick={handleAdd}
                  onMouseEnter={(e) => addButtonEffect.handleMouseEnter(e)}
                  onMouseLeave={(e) => addButtonEffect.handleMouseLeave(e)}
                  onMouseMove={addButtonEffect.handleMouseMove}
                  onWheel={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="px-6 py-3 rounded-lg font-medium transition-colors bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg dark:shadow-white/20 overflow-hidden"
                  style={{ 
                    borderRadius: '12px',
                    ...addButtonEffect.getButtonStyle(),
                  }}
                >
                  <span className="relative z-10">Добавить в корзину</span>
                </button>
              </div>
            )}
            
            {isInCart && (
              <div className="text-center py-2 text-gray-600 dark:text-gray-400">
                Функция уже добавлена в корзину
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
