import { useProjectStore } from '@/store/useProjectStore';
import { useLocation } from 'react-router-dom';
import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useTheme } from '@/hooks/useTheme';

export function StepsIndicator() {
  const { currentStep, currentProject } = useProjectStore();
  const location = useLocation();
  const { theme } = useTheme();
  const isClientPage = location.pathname.startsWith('/quote');
  const prevStepRef = useRef<number | null>(null);
  // Страница успеха - только когда шаг 4, статус проекта 'sent' И действительно отображается страница успеха
  // Проверяем наличие элемента с классом success-check-glow в DOM - это элемент страницы успеха
  // Если элемента нет, значит мы на этапе корзины, даже если статус 'sent'
  const [hasSuccessPageElement, setHasSuccessPageElement] = useState(false);
  
  useEffect(() => {
    if (currentStep === 4) {
      const checkSuccessPage = () => {
        const element = document.querySelector('.success-check-glow');
        setHasSuccessPageElement(!!element);
      };
      checkSuccessPage();
      // Проверяем периодически, так как элемент может появиться/исчезнуть
      const interval = setInterval(checkSuccessPage, 100);
      return () => clearInterval(interval);
    } else {
      setHasSuccessPageElement(false);
    }
  }, [currentStep]);
  
  const isSuccessPage = currentStep === 4 && currentProject?.status === 'sent' && hasSuccessPageElement;

  useEffect(() => {
    prevStepRef.current = currentStep;
  }, [currentStep]);

  // Принудительное обновление при изменении темы
  useEffect(() => {
    // Это заставит компонент перерисоваться при изменении темы
  }, [theme]);

  if (!isClientPage) return null;

  const steps = [
    {
      id: 1,
      iconStroke: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      iconSolid: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
    {
      id: 2,
      iconStroke: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      iconSolid: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
        </svg>
      ),
    },
    {
      id: 3,
      iconStroke: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      iconSolid: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
        </svg>
      ),
    },
    {
      id: 4,
      iconStroke: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      iconSolid: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M7 18c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM1 2v2h2l3.6 7.59-1.35 2.45c-.15.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
      ),
    },
  ];

  // Пересчитываем стили при изменении темы
  const circleStyles = useMemo(() => {
    // Определяем цвет для каждого шага
    const getStepColor = (stepId: number) => {
      if (stepId < currentStep) return '#5EE34C'; // Выполненные - зеленые
      if (stepId === currentStep) {
        // Текущий шаг - темно-серый для темной темы, светло-серый для светлой (используется только для границы, основной цвет - градиент)
        return theme === 'dark' ? '#4A4A4A' : '#E5E7EB';
      }
      // Невыполненные - светло-серые для светлой темы, темно-серые для темной
      return theme === 'dark' ? '#1A1A1A' : '#E5E7EB';
    };

    return steps.map((step, index) => {
      const circleColor = getStepColor(step.id);
      const nextStepId = index < steps.length - 1 ? steps[index + 1].id : null;
      
      // Для текущего шага применяем градиент от зеленого к светлому, смещенный левее
      // На странице успеха шаг 4 полностью зеленый и solid
      const circleStyle = step.id === currentStep
        ? (isSuccessPage && step.id === 4
            ? {
                backgroundColor: '#5EE34C',
              }
            : {
                background: theme === 'dark' 
                  ? 'linear-gradient(to right, rgb(94, 227, 76) 0%, rgb(94, 227, 76) 0.5%, rgb(26, 26, 26) 40%)'
                  : 'linear-gradient(to right, rgb(94, 227, 76) 0%, rgb(94, 227, 76) 0.5%, rgb(229, 231, 235) 40%)',
                border: theme === 'dark' ? '2px solid #1A1A1A' : '2px solid #D1D5DB',
              })
        : {
            backgroundColor: circleColor,
          };
      
      return { step, index, circleStyle, nextStepId, circleColor };
    });
  }, [theme, currentStep, isSuccessPage, steps]);

  const getConnectorStyle = useCallback((stepId: number, nextStepId: number) => {
    // Если следующий шаг - текущий активный, вся полоса зеленая
    if (nextStepId === currentStep) {
      return {
        backgroundColor: '#5EE34C',
      };
    }
    // Если шаг выполнен, полоса зеленая
    if (stepId < currentStep) {
      return {
        backgroundColor: '#5EE34C',
      };
    }
    // Иначе зависит от темы
    return {
      backgroundColor: theme === 'dark' ? '#1A1A1A' : '#E5E7EB',
    };
  }, [theme, currentStep]);

  return (
    <>
      <div className="flex items-center gap-0" style={{ height: '32px' }}>
        {circleStyles.map(({ step, index, circleStyle, nextStepId }) => {
          
          // Определяем, был ли этот шаг активным ранее (для анимации уменьшения)
          const isActive = step.id === currentStep;
          const wasActiveBefore = prevStepRef.current === step.id;
          const shouldShrink = wasActiveBefore && !isActive;
          
          return (
            <div key={`${step.id}-${theme}`} className="flex items-center" style={{ height: '32px' }}>
              {/* Круг */}
              <div
                className={`relative rounded-full flex items-center justify-center ${
                  isActive ? 'circle-expand' : shouldShrink ? 'circle-shrink' : ''
                }`}
                style={{
                  width: '32px',
                  height: '32px',
                  ...circleStyle,
                  transition: 'background-color 0.4s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.4s cubic-bezier(0.4, 0, 0.2, 1), background 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {/* Иконка */}
                <div
                  style={{
                    color: (() => {
                      // Выполненные шаги - зеленый
                      if (step.id < currentStep) return '#166534';
                      // Шаг 4 на странице успеха (после отправки) - зеленый
                      // Используем isSuccessPage, который проверяет наличие элемента страницы успеха в DOM
                      if (isSuccessPage && step.id === 4) return '#166534';
                      // Все остальные случаи, включая шаг 4 на этапе корзины - черный/белый в зависимости от темы
                      return theme === 'dark' ? '#fff' : '#000';
                    })(),
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  {/* На этапе корзины (шаг 4, но не отправлено) иконка должна быть stroke */}
                  {/* Иконка solid только для выполненных шагов (step.id < currentStep) или для шага 4 на странице успеха */}
                  {(() => {
                    // Выполненные шаги - solid
                    if (step.id < currentStep) {
                      return step.iconSolid;
                    }
                    // Шаг 4 на странице успеха (после отправки) - solid
                    // Используем isSuccessPage, который проверяет наличие элемента страницы успеха в DOM
                    if (isSuccessPage && step.id === 4) {
                      return step.iconSolid;
                    }
                    // Все остальные случаи, включая шаг 4 на этапе корзины - stroke
                    return step.iconStroke;
                  })()}
                </div>
              </div>
              
              {/* Соединительная полоса (кроме последнего шага) */}
              {index < steps.length - 1 && (
                <div
                  key={`connector-${step.id}-${theme}`}
                  className={`${
                    nextStepId === currentStep ? 'line-fill' : ''
                  }`}
                  style={{
                    width: '20px',
                    height: '4px',
                    borderRadius: '2px',
                    ...getConnectorStyle(step.id, steps[index + 1].id),
                    transition: 'background-color 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes circleExpand {
          from {
            width: 32px;
            height: 32px;
          }
          to {
            width: 36px;
            height: 36px;
          }
        }
        
        @keyframes circleShrink {
          from {
            width: 36px;
            height: 36px;
          }
          to {
            width: 32px;
            height: 32px;
          }
        }
        
        @keyframes lineFill {
          from {
            background-color: #F3F4F6;
          }
          to {
            background-color: #5EE34C;
          }
        }
        
        .circle-expand {
          animation: circleExpand 0.6s ease-out 0.3s forwards;
        }
        
        .circle-shrink {
          animation: circleShrink 0.6s ease-out forwards;
        }
        
        .line-fill {
          animation: lineFill 0.3s ease-out forwards;
        }
      `}</style>
    </>
  );
}
