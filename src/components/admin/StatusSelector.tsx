import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { flushSync, createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProjectStatus } from '@/types';

export const STATUS_CONFIG: Record<ProjectStatus, { label: string; icon: JSX.Element; color: string }> = {
  draft: {
    label: 'Черновик',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
    color: 'gray',
  },
  sent: {
    label: 'Отправлена',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
      </svg>
    ),
    color: 'blue',
  },
  in_work: {
    label: 'В работе',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
    color: 'yellow',
  },
  won: {
    label: 'Выиграна',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'green',
  },
  lost: {
    label: 'Проиграна',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'red',
  },
  quote: {
    label: 'КП',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    color: 'purple',
  },
  contract: {
    label: 'Договор',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'blue',
  },
};

interface StatusSelectorProps {
  currentStatus: ProjectStatus;
  onStatusChange: (status: ProjectStatus) => void;
}

// Глобальное событие для закрытия всех селекторов кроме текущего
const CLOSE_OTHER_SELECTORS_EVENT = 'close-other-status-selectors';

export function StatusSelector({ currentStatus, onStatusChange }: StatusSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; direction: 'up' | 'down' } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const justOpenedRef = useRef(false);
  const instanceIdRef = useRef(Math.random().toString(36).substr(2, 9));

  // Слушаем событие закрытия других селекторов
  useEffect(() => {
    const handleCloseOthers = (event: CustomEvent) => {
      if (event.detail !== instanceIdRef.current) {
        setIsOpen(false);
        setDropdownPosition(null);
      }
    };

    window.addEventListener(CLOSE_OTHER_SELECTORS_EVENT as any, handleCloseOthers as EventListener);
    return () => {
      window.removeEventListener(CLOSE_OTHER_SELECTORS_EVENT as any, handleCloseOthers as EventListener);
    };
  }, []);

  // Обновляем позицию при изменении размера окна или скролле
  useLayoutEffect(() => {
    if (isOpen && buttonRef.current && dropdownPosition) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 300;
      const spaceBelow = window.innerHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;
      
      const newPosition = spaceBelow >= dropdownHeight || spaceBelow > spaceAbove
        ? {
            top: buttonRect.bottom + 8,
            left: buttonRect.right,
            direction: 'down' as const,
          }
        : {
            top: buttonRect.top - 8,
            left: buttonRect.right,
            direction: 'up' as const,
          };
      
      // Обновляем только если позиция изменилась
      if (newPosition.top !== dropdownPosition.top || newPosition.left !== dropdownPosition.left || newPosition.direction !== dropdownPosition.direction) {
        setDropdownPosition(newPosition);
      }
    }
  }, [isOpen, dropdownPosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Не закрываем, если только что открыли
      if (justOpenedRef.current) {
        return;
      }
      
      if (
        (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) &&
        (buttonRef.current && !buttonRef.current.contains(event.target as Node)) &&
        (containerRef.current && !containerRef.current.contains(event.target as Node))
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      // Используем небольшую задержку, чтобы не закрыть сразу после открытия
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 10);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  const currentConfig = STATUS_CONFIG[currentStatus];

  return (
    <>
      <div 
        className="relative" 
        ref={containerRef}
        data-status-selector
        onMouseEnter={(e) => e.stopPropagation()}
        onMouseLeave={(e) => e.stopPropagation()}
        onPointerEnter={(e) => e.stopPropagation()}
        onPointerLeave={(e) => e.stopPropagation()}
        style={{ position: 'relative', zIndex: 1 }}
      >
        <motion.button
          ref={buttonRef}
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          onMouseEnter={(e) => {
            e.stopPropagation();
          }}
          onMouseLeave={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const newIsOpen = !isOpen;
            
            if (newIsOpen && buttonRef.current) {
              // Закрываем все другие селекторы
              window.dispatchEvent(new CustomEvent(CLOSE_OTHER_SELECTORS_EVENT, { 
                detail: instanceIdRef.current 
              }));
              
              // Вычисляем позицию синхронно при клике
              const buttonRect = buttonRef.current.getBoundingClientRect();
              const dropdownHeight = 300;
              const spaceBelow = window.innerHeight - buttonRect.bottom;
              const spaceAbove = buttonRect.top;
              
              const position = spaceBelow >= dropdownHeight || spaceBelow > spaceAbove
                ? {
                    top: buttonRect.bottom + 8,
                    left: buttonRect.right,
                    direction: 'down' as const,
                  }
                : {
                    top: buttonRect.top - 8,
                    left: buttonRect.right,
                    direction: 'up' as const,
                  };
              
              // Устанавливаем оба состояния синхронно
              flushSync(() => {
                setDropdownPosition(position);
                setIsOpen(true);
              });
            } else {
              setIsOpen(false);
              setDropdownPosition(null);
            }
          }}
            className={`
            flex items-center gap-2 px-3 py-1.5 text-sm font-medium transition-colors relative
            ${currentConfig.color === 'gray' ? 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300' : ''}
            ${currentConfig.color === 'blue' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' : ''}
            ${currentConfig.color === 'yellow' ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' : ''}
            ${currentConfig.color === 'green' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : ''}
            ${currentConfig.color === 'red' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' : ''}
            ${currentConfig.color === 'purple' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' : ''}
            hover:opacity-80
          `}
          style={{ 
            position: 'relative', 
            zIndex: 1, 
            borderRadius: '10px',
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
        {currentConfig.icon}
        <span>{currentConfig.label}</span>
        <motion.svg 
          className="w-4 h-4" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </motion.svg>
      </motion.button>
      </div>

      {isOpen && dropdownPosition && createPortal(
        <AnimatePresence mode="wait">
          <motion.div
            key="dropdown"
            initial={{ opacity: 0, y: dropdownPosition.direction === 'down' ? -10 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: dropdownPosition.direction === 'down' ? -10 : 10 }}
            transition={{ duration: 0.2 }}
            className="fixed bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-[#1A1A1A] shadow-2xl overflow-hidden"
            style={{ 
              borderRadius: '10px',
              zIndex: 99999999,
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
              transform: dropdownPosition.direction === 'up' 
                ? 'translate(-100%, -100%)' 
                : 'translateX(-100%)',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05)',
              position: 'fixed',
              pointerEvents: 'auto',
              width: 'fit-content',
              minWidth: 'fit-content',
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            ref={dropdownRef}
          >
            <div style={{ padding: '2px' }}>
              {(Object.keys(STATUS_CONFIG) as ProjectStatus[]).map((status) => {
                const config = STATUS_CONFIG[status];
                const isSelected = status === currentStatus;
                return (
                  <button
                    key={status}
                    onClick={() => {
                      onStatusChange(status);
                      setIsOpen(false);
                    }}
                    className={`
                      flex items-center gap-2 text-sm transition-colors
                      ${isSelected 
                        ? 'bg-gray-100 dark:bg-[#111111] text-gray-900 dark:text-white' 
                        : 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] text-gray-700 dark:text-gray-300'
                      }
                    `}
                    style={{ 
                      padding: '10px 16px',
                      borderRadius: '10px',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                  >
                    {config.icon}
                    <span>{config.label}</span>
                    {isSelected && (
                      <svg className="w-4 h-4 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

