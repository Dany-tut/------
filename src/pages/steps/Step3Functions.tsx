import { useState, useMemo, useEffect, useRef } from 'react';
import { useProjectStore } from '@/store/useProjectStore';
import { FilterButtons } from '@/components/FilterButtons';
import { FunctionCard } from '@/components/FunctionCard';
import { FixedNavigation } from '@/components/FixedNavigation';
import type { FunctionCategory } from '@/types';

const CATEGORY_LABELS: Record<string, string> = {
  base: 'Базовый функционал',
  interface: 'Интерфейс',
  interiors: 'Интерьеры',
  equipment: 'Оборудование',
  addons: 'Допы',
};

export function Step3Functions() {
  const { 
    functions, 
    prevStep, 
    nextStep, 
    currentProject, 
    scrollPositions, 
    currentStep,
    saveStepUIState,
    getStepUIState,
  } = useProjectStore();
  
  const [selectedCategory, setSelectedCategory] = useState<FunctionCategory | 'all'>('all');
  const prevStepRef = useRef<number>(currentStep);
  const hasRestoredState = useRef(false);
  
  const selectedCount = currentProject?.selectedFunctions.length || 0;
  const hasFunctions = selectedCount > 0;

  // Восстановление сохраненного состояния категории при монтировании
  useEffect(() => {
    if (!hasRestoredState.current) {
      const savedState = getStepUIState(3);
      if (savedState?.selectedCategory) {
        setSelectedCategory(savedState.selectedCategory);
      }
      hasRestoredState.current = true;
    }
  }, [getStepUIState]);

  // Сохранение состояния категории при изменении
  useEffect(() => {
    if (hasRestoredState.current) {
      saveStepUIState(3, { selectedCategory });
    }
  }, [selectedCategory, saveStepUIState]);

  // Восстановление состояния UI при переходе между шагами
  useEffect(() => {
    const wasBackward = prevStepRef.current > currentStep;
    
    if (wasBackward) {
      // Возврат назад - восстанавливаем состояние UI
      const savedState = getStepUIState(3);
      if (savedState?.selectedCategory) {
        setSelectedCategory(savedState.selectedCategory);
      }
    }
    
    prevStepRef.current = currentStep;
  }, [currentStep, getStepUIState]);

  const filteredFunctions = useMemo(() => {
    if (selectedCategory === 'all') return functions;
    // Фильтруем по категории
    return functions.filter((f) => f.category === selectedCategory);
  }, [functions, selectedCategory]);

  const groupedFunctions = useMemo(() => {
    const grouped: Record<string, typeof functions> = {};
    filteredFunctions.forEach((func) => {
      if (!grouped[func.category]) {
        grouped[func.category] = [];
      }
      grouped[func.category].push(func);
    });
    return grouped;
  }, [filteredFunctions]);


  return (
    <div>
      <div className="mb-0 md:mb-8" style={{ minHeight: '60px', marginBottom: '0px' }}>
        <h1 className="text-2xl md:text-3xl font-bold mb-0 md:mb-4 text-black dark:text-white" style={{ marginBottom: '0px' }}>
          Выберите функционал
        </h1>
      </div>

      <FilterButtons 
        selectedCategory={selectedCategory} 
        onSelect={(category) => {
          setSelectedCategory(category);
          // Прокручиваем на самый верх при выборе категории
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        functions={functions}
        selectedFunctions={currentProject?.selectedFunctions || []}
      />

      <div style={{ minHeight: '200px' }}>
      {selectedCategory === 'all' ? (
        // Показываем все категории, если выбрано "Все категории"
        Object.entries(groupedFunctions).map(([category, categoryFunctions]) => {
          return (
            <div key={category} className="mb-6 last:mb-0" style={{ minHeight: '300px' }}>
              <h2 className="text-xl md:text-2xl font-semibold mb-4 text-black dark:text-white" style={{ height: '32px' }}>
                {CATEGORY_LABELS[category] || category}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                {categoryFunctions.map((func) => (
                  <div key={func.id} className="h-full">
                    <FunctionCard functionItem={func} />
                  </div>
                ))}
              </div>
            </div>
          );
        })
      ) : (
        // Показываем только выбранную категорию
        groupedFunctions[selectedCategory] && (
          <div className="mb-6 last:mb-0" style={{ minHeight: '300px' }}>
            <h2 className="text-xl md:text-2xl font-semibold mb-4 text-black dark:text-white" style={{ height: '32px' }}>
              {CATEGORY_LABELS[selectedCategory] || selectedCategory}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {groupedFunctions[selectedCategory].map((func) => (
                <div key={func.id} className="h-full">
                  <FunctionCard functionItem={func} />
                </div>
              ))}
            </div>
          </div>
        )
      )}
      </div>

      {filteredFunctions.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <p>Функции не найдены</p>
        </div>
      )}

      {/* Отступ снизу для фиксированной навигации */}
      <div className="h-24 md:h-28"></div>
      
      {/* Фиксированная навигация */}
      <FixedNavigation
        showBack
        onBack={prevStep}
        onContinue={nextStep}
        continueLabel="К корзине"
        continueDisabled={!hasFunctions}
        hideCart
      />
    </div>
  );
}
