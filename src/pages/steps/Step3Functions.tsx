import { useState, useMemo, useEffect, useRef } from 'react';
import { useProjectStore } from '@/store/useProjectStore';
import { useTheme } from '@/hooks/useTheme';
import { FilterButtons } from '@/components/FilterButtons';
import { FunctionCard } from '@/components/FunctionCard';
import { TariffPackageCard } from '@/components/TariffPackageCard';
import { FixedNavigation } from '@/components/FixedNavigation';
import { Step3Ambient } from '@/components/Step3Ambient';
import { FuturisticCursor } from '@/components/FuturisticCursor';
import { playAddSound, playRemoveSound } from '@/utils/sounds';
import type { FunctionCategory, AddonGroup } from '@/types';

const CARD_BLOCK_MIN_HEIGHT = '420px';

export function Step3Functions() {
  const { theme } = useTheme();
const {
    functions,
    tariffPackages,
    prevStep,
    nextStep,
    currentProject,
    scrollPositions,
    currentStep,
    saveStepUIState,
    getStepUIState,
    selectPackage,
    clearPackage,
    refreshCatalog,
  } = useProjectStore();
  const isDark = theme === 'dark';
  
  const [selectedCategory, setSelectedCategory] = useState<FunctionCategory | 'tariffs'>('tariffs');
  const [selectedAddonGroup, setSelectedAddonGroup] = useState<AddonGroup | 'all'>('all');
  const prevStepRef = useRef<number>(currentStep);
  const hasRestoredState = useRef(false);
  
  const selectedPackageId = currentProject?.selectedPackageId;
  const selectedCount = currentProject?.selectedFunctions.length || 0;
  const hasFunctions = selectedCount > 0 || !!selectedPackageId;

  // При открытии шага подтягиваем тарифы и функции с API (изменения из админки сразу видны)
  useEffect(() => {
    refreshCatalog();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Восстановление сохраненного состояния категории при монтировании
  useEffect(() => {
    if (!hasRestoredState.current) {
      const savedState = getStepUIState(3);
      if (savedState?.selectedCategory && savedState.selectedCategory !== 'all') {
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
      if (savedState?.selectedCategory && savedState.selectedCategory !== 'all') {
        setSelectedCategory(savedState.selectedCategory);
      }
    }
    
    prevStepRef.current = currentStep;
  }, [currentStep, getStepUIState]);

  const filteredFunctions = useMemo(() => {
    return functions.filter((f) => f.category === selectedCategory);
  }, [functions, selectedCategory]);

  const addonsByGroup = useMemo(() => {
    const addons = functions.filter((f) => f.category === 'addons');
    if (selectedCategory !== 'addons' || selectedAddonGroup === 'all') {
      return addons;
    }
    return addons.filter((f) => f.addonGroup === selectedAddonGroup);
  }, [functions, selectedCategory, selectedAddonGroup]);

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
    <div className="relative">
      {/* Фоновый слой: звёзды, частицы, искры (только в тёмной теме) */}
      {isDark && (
        <div className="absolute inset-0 rounded-2xl" style={{ top: -24, bottom: -24, left: -24, right: -24, zIndex: 0, overflow: 'visible' }}>
          <Step3Ambient />
        </div>
      )}
      {isDark && <FuturisticCursor />}

      <div className="relative z-10">
        {/* Блок заголовка и категорий с подложкой блюра, как в админке (под проекты и категории) */}
        <div
          className="sticky relative"
          style={{
            top: 'calc(64px + 4px + env(safe-area-inset-top))',
            overflow: 'visible',
            zIndex: 60,
          }}
        >
          {/* Blur подложка — от самого верха до категорий; сверху плотнее, чтобы не просвечивало */}
          <div
            className="absolute pointer-events-none hidden md:block"
            style={{
              top: '-100px',
              left: '-48px',
              right: '-48px',
              bottom: '-48px',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              background: isDark
                ? 'linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.5) 20%, rgba(0,0,0,0.25) 45%, transparent 75%)'
                : 'linear-gradient(to bottom, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.55) 20%, rgba(255,255,255,0.25) 45%, transparent 75%)',
              maskImage: 'linear-gradient(to bottom, black 0%, black 12%, rgba(0,0,0,0.95) 18%, black 25%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 12%, rgba(0,0,0,0.95) 18%, black 25%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              zIndex: -1,
            }}
          />
          <div className="relative z-10">
            <div className="mb-0 md:mb-8" style={{ minHeight: '60px', marginBottom: '0px' }}>
              <h1
                className="text-2xl md:text-3xl font-bold mb-0 md:mb-4 text-black dark:text-white"
                style={{
                  marginBottom: '0px',
                  ...(isDark && {
                    textShadow: '0 0 40px rgba(100, 180, 255, 0.35), 0 0 80px rgba(100, 180, 255, 0.15)',
                  }),
                }}
              >
                Выберите функционал
              </h1>
            </div>
            <FilterButtons
              selectedCategory={selectedCategory}
              onSelect={(category) => {
                setSelectedCategory(category);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              functions={functions}
              selectedFunctions={currentProject?.selectedFunctions || []}
              selectedPackageId={selectedPackageId}
              selectedAddonGroup={selectedAddonGroup}
              onAddonGroupSelect={setSelectedAddonGroup}
            />
          </div>
        </div>

      <div style={{ minHeight: CARD_BLOCK_MIN_HEIGHT }}>
      {selectedCategory === 'tariffs' ? (
        /* Вкладка Тарифы — 3 пакета */
        <div className="mb-6 last:mb-0 relative" style={{ minHeight: CARD_BLOCK_MIN_HEIGHT }}>
          {/* Фоновое свечение опущено, чтобы не перекрывать карточки и текст */}
          <div 
            className="absolute -inset-8 -z-10 rounded-3xl opacity-60 dark:opacity-30"
            style={{
              background: 'radial-gradient(ellipse 55% 35% at 50% 55%, rgba(59, 130, 246, 0.06) 0%, rgba(13, 148, 136, 0.04) 40%, rgba(124, 58, 237, 0.03) 70%, transparent 100%)',
            }}
            aria-hidden
          />
          <div className="grid grid-cols-1 lg:grid-cols-[repeat(3,minmax(260px,1fr))] gap-6 md:gap-8 items-stretch">
            {tariffPackages.map((pkg, index) => (
              <div key={pkg.id} className="h-full min-h-0 min-w-[260px] flex">
                <TariffPackageCard
                  pkg={pkg}
                  index={index}
                  isSelected={selectedPackageId === pkg.id}
                  hasSelection={!!selectedPackageId}
                  onSelect={() => {
                    if (selectedPackageId === pkg.id) {
                      playRemoveSound();
                      clearPackage();
                    } else {
                      playAddSound();
                      selectPackage(pkg.id);
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        groupedFunctions[selectedCategory] && (
          <div className="mb-6 last:mb-0 w-full" style={{ minHeight: CARD_BLOCK_MIN_HEIGHT }}>
            <div className="grid w-full grid-cols-1 gap-6 md:gap-8 lg:grid-cols-[repeat(3,minmax(0,1fr))] lg:items-stretch">
              {(selectedCategory === 'addons' ? addonsByGroup : groupedFunctions[selectedCategory]).map((func) => (
                <div key={func.id} className="flex min-h-0 min-w-0 flex-col">
                  <FunctionCard functionItem={func} />
                </div>
              ))}
            </div>
          </div>
        )
      )}
      </div>

      {selectedCategory !== 'tariffs' && (selectedCategory === 'addons' ? addonsByGroup.length === 0 : filteredFunctions.length === 0) && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <p>Функции не найдены</p>
        </div>
      )}

        {/* Отступ снизу для фиксированной навигации */}
        <div className="h-24 md:h-28"></div>
      </div>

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
