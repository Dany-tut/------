import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { ImageAnalysisResult, AnalysisSummary } from '@/types/buildingAnalysis';
import {
  formatDetailLevel,
  formatHeightCategory,
} from '@/utils/buildingAnalyzer';
import { Card } from './Card';

interface BuildingAnalysisResultsProps {
  results: ImageAnalysisResult[];
  summary: AnalysisSummary;
  onBuildingFeedback?: (resultId: string, buildingId: string, selectionId?: string) => void;
  feedbacks?: Map<string, any>; // Map<analysisId, AnalysisFeedback>
  collapsible?: boolean; // Включить сворачивание карточек (по умолчанию false)
}

// Категории объектов для вкладок
const CATEGORY_TABS: Array<{ id: string; label: string; category: 'building' | 'commercial' | 'playground' | 'sports' | 'social' | 'territory' | 'greenery' | 'other' | 'all' }> = [
  { id: 'all', label: 'Все объекты', category: 'all' },
  { id: 'buildings', label: 'Здания', category: 'building' },
  { id: 'commercial', label: 'Сооружения — коммерция', category: 'commercial' },
  { id: 'playgrounds', label: 'Детские площадки', category: 'playground' },
  { id: 'sports', label: 'Спортивные площадки', category: 'sports' },
  { id: 'social', label: 'Социальная инфраструктура', category: 'social' },
  { id: 'territory', label: 'Участки', category: 'territory' },
  { id: 'greenery', label: 'Зеленые зоны', category: 'greenery' },
];

export function BuildingAnalysisResults({
  results,
  summary,
  onBuildingFeedback,
  feedbacks,
  collapsible = false, // По умолчанию сворачивание отключено
}: BuildingAnalysisResultsProps) {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; name: string } | null>(null);
  const [expandedBuildings, setExpandedBuildings] = useState<Set<string>>(new Set());
  
  // Инициализируем все карточки как развернутые, если сворачивание включено
  useEffect(() => {
    if (collapsible && results.length > 0) {
      const allBuildingIds = new Set<string>();
      results.forEach(result => {
        result.buildings.forEach(building => {
          allBuildingIds.add(building.id);
        });
      });
      // Если это первая инициализация (expandedBuildings пустой), добавляем все карточки
      // Иначе добавляем только новые карточки, сохраняя состояние существующих
      setExpandedBuildings(prev => {
        if (prev.size === 0) {
          // Первая инициализация - все карточки развернуты
          return new Set(allBuildingIds);
        } else {
          // Добавляем только новые карточки
          const newSet = new Set(prev);
          allBuildingIds.forEach(id => {
            if (!newSet.has(id)) {
              newSet.add(id);
            }
          });
          return newSet;
        }
      });
    }
  }, [results, collapsible]);
  
  const toggleBuilding = (buildingId: string) => {
    setExpandedBuildings(prev => {
      const newSet = new Set(prev);
      if (newSet.has(buildingId)) {
        newSet.delete(buildingId);
      } else {
        newSet.add(buildingId);
      }
      return newSet;
    });
  };
  
  // Если сворачивание отключено, все карточки считаются развернутыми
  const isBuildingExpanded = (buildingId: string) => {
    if (!collapsible) return true; // Всегда развернуто, если сворачивание отключено
    return expandedBuildings.has(buildingId);
  };

  // Закрытие модального окна по клавише Esc
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && enlargedImage) {
        setEnlargedImage(null);
      }
    };

    if (enlargedImage) {
      window.addEventListener('keydown', handleEscape);
      // Блокируем прокрутку страницы при открытом модальном окне
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [enlargedImage]);

  return (
    <div className="space-y-4">
      {/* Модальное окно для просмотра изображения */}
      {enlargedImage && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 dark:bg-black/90 p-4"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="relative max-w-7xl max-h-full">
            <img
              src={enlargedImage.url}
              alt={enlargedImage.name}
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={() => setEnlargedImage(null)}
              className="absolute top-4 right-4 bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-white rounded-full p-2 hover:bg-white dark:hover:bg-gray-700 transition-colors"
              title="Закрыть (Esc)"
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
            <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
              {enlargedImage.name}
            </div>
          </div>
        </div>
      )}
      {/* Краткая сводка */}
      <Card className="p-4">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Краткая сводка анализа
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="bg-gray-50 dark:bg-[#111111] p-3 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              Зданий
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {results.reduce((sum, r) => {
                return sum + (r.buildings?.filter(b => b.category === 'building' || b.category === 'commercial' || b.category === 'other').length || 0);
              }, 0)}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-[#111111] p-3 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              Социальная инфраструктура
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {results.reduce((sum, r) => {
                return sum + (r.buildings?.filter(b => b.category === 'social').length || 0);
              }, 0)}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-[#111111] p-3 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              Фасад
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {formatDetailLevel(summary.facadeDetailLevel)}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-[#111111] p-3 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              Площадь территории
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {(() => {
                // Площадь территории = сумма площадей всех строений в рамках участка
                const totalTerritoryArea = results.reduce((sum, r) => {
                  return sum + (r.buildings?.reduce((buildingSum, b) => {
                    // Учитываем все строения (здания, коммерция, социальная инфраструктура)
                    // Исключаем только территории, зеленые зоны, спортивные площадки и детские площадки
                    if (b.category !== 'territory' && b.category !== 'greenery' && b.category !== 'sports' && b.category !== 'playground') {
                      return buildingSum + (b.area || 0);
                    }
                    return buildingSum;
                  }, 0) || 0);
                }, 0);
                return totalTerritoryArea > 0 ? `${totalTerritoryArea.toLocaleString('ru-RU')} м²` : '-';
              })()}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-[#111111] p-3 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              Двор
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {formatDetailLevel(summary.courtyardDetailLevel)}
            </p>
          </div>
        </div>
        
        {/* Материалы для всего участка */}
        {summary.commonMaterials.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-[#1A1A1A]">
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Материалы:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {summary.commonMaterials.map((material, index) => (
                  <span
                    key={index}
                    className="px-2 py-0.5 bg-gray-100 dark:bg-[#1A1A1A] text-gray-700 dark:text-gray-300 rounded text-xs"
                  >
                    {material}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Детальный анализ по каждому изображению */}
      {results.map((result, resultIndex) => (
        <motion.div
          key={result.imageId}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: resultIndex * 0.1 }}
        >
          <Card className="p-4">
            <div className="flex items-start gap-4 mb-4">
              {/* Превью изображения */}
              {result.imageUrl && (
                <div className="flex-shrink-0">
                  <img
                    src={result.imageUrl}
                    alt={result.imageName || 'Изображение'}
                    className="w-32 h-32 object-cover rounded-lg border border-gray-200 dark:border-[#1A1A1A] cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => setEnlargedImage({ url: result.imageUrl!, name: result.imageName || 'Изображение' })}
                    title="Кликните для просмотра в полном размере"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                    {result.imageName || 'Изображение'}
                  </h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0 ml-2">
                    {result.processingTime}мс
                  </span>
                </div>
                {result.selectedBuildingsCount && result.selectedBuildingsCount > 0 && (() => {
                  // Подсчитываем объекты по категориям
                  const categoryCounts: Record<string, number> = {};
                  result.buildings.forEach(building => {
                    const category = building.category || 'other';
                    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
                  });
                  
                  // Формируем строку с разбивкой по категориям
                  const parts: string[] = [];
                  if (categoryCounts['building']) {
                    parts.push(`зданий: ${categoryCounts['building']}`);
                  }
                  if (categoryCounts['sports']) {
                    parts.push(`спортивные площадки — ${categoryCounts['sports']}`);
                  }
                  if (categoryCounts['social']) {
                    parts.push(`соц инфра ${categoryCounts['social']}`);
                  }
                  if (categoryCounts['commercial']) {
                    parts.push(`сооружения — ${categoryCounts['commercial']}`);
                  }
                  if (categoryCounts['playground']) {
                    parts.push(`детские площадки — ${categoryCounts['playground']}`);
                  }
                  if (categoryCounts['territory']) {
                    parts.push(`участки — ${categoryCounts['territory']}`);
                  }
                  if (categoryCounts['greenery']) {
                    parts.push(`зеленые зоны — ${categoryCounts['greenery']}`);
                  }
                  if (categoryCounts['other']) {
                    parts.push(`другое — ${categoryCounts['other']}`);
                  }
                  
                  return (
                    <p className="text-sm text-blue-600 dark:text-blue-400">
                      Выделено {parts.join(', ')}
                    </p>
                  );
                })()}
              </div>
            </div>

            {/* Вкладки категорий */}
            <div className="mb-4">
              <div className="flex flex-wrap gap-2">
                {CATEGORY_TABS.map((tab) => {
                  const count = tab.category === 'all' 
                    ? result.buildings.length 
                    : result.buildings.filter(b => b.category === tab.category).length;
                  
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                        activeTab === tab.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1A1A1A]'
                      }`}
                    >
                      {tab.label} {count > 0 && `(${count})`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Анализ объектов - 3 колонки */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
              {result.buildings
                .map((building, originalIndex) => ({ building, originalIndex }))
                .filter(({ building }) => {
                  if (activeTab === 'all') return true;
                  const tab = CATEGORY_TABS.find(t => t.id === activeTab);
                  return tab && building.category === tab.category;
                })
                .map(({ building, originalIndex }, filteredIndex) => {
                // Находим соответствующее превью для этого здания
                const selectionPreview = result.selections?.[originalIndex];
                
                // Получаем обратную связь для этого здания
                const feedback = feedbacks?.get(result.imageId);
                
                // Проверяем, есть ли исправления для этого здания
                const hasCorrections = feedback?.corrections?.buildings?.some(
                  (b: any) => b.buildingId === building.id && b.corrections && Object.keys(b.corrections).length > 0
                ) || false;
                
                const buildingTitle = (() => {
                  let title = '';
                  if (building.category === 'building') {
                    title = 'Здание';
                  } else if (building.category === 'commercial') {
                    title = 'Сооружение';
                  } else if (building.category === 'playground') {
                    title = 'Детская площадка';
                  } else if (building.category === 'sports') {
                    title = 'Спортивная площадка';
                  } else if (building.category === 'social') {
                    if (building.socialType === 'school') {
                      title = 'Школа';
                    } else if (building.socialType === 'kindergarten') {
                      title = 'Детский сад';
                    } else {
                      title = 'Социальный объект';
                    }
                  } else if (building.category === 'territory') {
                    title = 'Участок';
                  } else if (building.category === 'greenery') {
                    title = 'Зеленая зона';
                  } else if (building.category === 'other') {
                    title = 'Объект';
                  } else {
                    title = 'Здание';
                  }
                  
                  // Добавляем номер только для категорий, где это имеет смысл
                  const categoriesWithNumbers = ['building', 'commercial', 'other'];
                  if (categoriesWithNumbers.includes(building.category || 'building')) {
                    return `${title} ${originalIndex + 1}`;
                  }
                  return title;
                })();

                return (
                <div
                  key={building.id}
                  className={`p-3 rounded-lg ${hasCorrections ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-300 dark:border-green-700' : 'bg-gray-50 dark:bg-[#111111]'}`}
                >
                  <div className="flex items-start gap-3 mb-2">
                    {/* Превью выделенного здания - квадратик слева */}
                    {selectionPreview?.previewUrl ? (
                      <div className="flex-shrink-0 relative group">
                        <div
                          className="bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
                          style={{ width: '60px', height: '60px', aspectRatio: '1' }}
                          onClick={() => {
                            setEnlargedImage({ url: selectionPreview.previewUrl!, name: `${buildingTitle} - ${result.imageName || 'Изображение'}` });
                          }}
                        >
                          <img
                            src={selectionPreview.previewUrl}
                            alt={`Превью ${buildingTitle}`}
                            className="w-full h-full object-cover"
                            title="Кликните для просмотра в полном размере"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex-shrink-0 bg-gray-100 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg flex items-center justify-center" style={{ width: '60px', height: '60px', aspectRatio: '1' }}>
                        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    
                    {/* Информация о здании */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <h4 className="font-semibold text-sm text-gray-900 dark:text-white">
                            {buildingTitle}
                            {hasCorrections && (
                              <span className="ml-2 text-xs text-green-600 dark:text-green-400">✓ Исправлено</span>
                            )}
                          </h4>
                        </div>
                        {onBuildingFeedback && (
                          <button
                            onClick={() => onBuildingFeedback(result.imageId, building.id, selectionPreview?.selectionId)}
                            className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex-shrink-0"
                          >
                            Обратная связь
                          </button>
                        )}
                      </div>
                      
                      {/* Комментарий пользователя - показываем всегда */}
                      {selectionPreview?.comment && (
                        <div className="mb-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-xs">
                          <span className="font-semibold text-blue-800 dark:text-blue-200">Ваш комментарий:</span>
                          <p className="text-blue-700 dark:text-blue-300 mt-1">{selectionPreview.comment}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Детальная информация - показываем только если развернуто (или если сворачивание отключено) */}
                  {isBuildingExpanded(building.id) && (
                  <div className="space-y-2">
                    {/* Категория объекта */}
                    {building.category && (
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                          Категория:
                        </p>
                        <p className="text-xs text-gray-900 dark:text-white">
                          {building.category === 'building' && 'Здание'}
                          {building.category === 'commercial' && 'Сооружение — коммерция'}
                          {building.category === 'playground' && 'Детская площадка'}
                          {building.category === 'sports' && 'Спортивная площадка'}
                          {building.category === 'social' && 'Социальная инфраструктура'}
                          {building.category === 'territory' && 'Участок'}
                          {building.category === 'greenery' && 'Зеленая зона'}
                          {building.category === 'other' && 'Другое'}
                        </p>
                        {building.socialType && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {building.socialType === 'school' && 'Школа'}
                            {building.socialType === 'kindergarten' && 'Детский сад'}
                          </p>
                        )}
                        {building.shape && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            Форма: {building.shape === 'cross' && 'Крест'}
                            {building.shape === 'p' && 'П-образная'}
                            {building.shape === 't' && 'Т-образная'}
                            {building.shape === 'rectangular' && 'Прямоугольная'}
                            {building.shape === 'other' && 'Другая'}
                          </p>
                        )}
                        {building.hasGreenery && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">
                            ✓ Есть зелень вокруг
                          </p>
                        )}
                        {building.hasPlaygrounds && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">
                            ✓ Есть детские площадки
                          </p>
                        )}
                      </div>
                    )}

                    {/* Высотность - только для зданий, не для территории, зеленых зон и спортивных площадок */}
                    {building.height && building.category !== 'sports' && building.category !== 'playground' && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                        Высотность:
                      </p>
                      <div className="space-y-1">
                        <p className="text-xs text-gray-900 dark:text-white">
                          {feedback?.corrections?.floors ? (
                            <>
                              <span className="line-through text-gray-500">
                                AI: {building.height.minFloors && building.height.maxFloors 
                                  ? `${building.height.minFloors}-${building.height.maxFloors} этажей`
                                  : `${building.height.floors} этажей`}
                              </span>
                              <span className="ml-2 text-green-600 dark:text-green-400 font-semibold">
                                → Менеджер: {feedback?.corrections?.floors || building.height.floors} этажей
                              </span>
                            </>
                          ) : (
                            building.height.minFloors && building.height.maxFloors
                              ? `${building.height.minFloors}-${building.height.maxFloors} этажей (${Math.round(building.height.estimatedHeight)} м)`
                              : `${building.height.floors} этажей (${Math.round(building.height.estimatedHeight)} м)`
                          )}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatHeightCategory(building.height.category)}
                        </p>
                      </div>
                    </div>
                    )}

                  </div>
                  )}
                </div>
                );
              })}
            </div>

            {/* Анализ окружения */}
            <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Окружение
                </h4>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDetailLevel(result.environment.detailLevel)}
                </span>
              </div>
              {result.environment.elements.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {result.environment.elements.map((element, elIndex) => (
                    <span
                      key={elIndex}
                      className="px-1.5 py-0.5 bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-[#1A1A1A] text-gray-700 dark:text-gray-300 rounded text-xs"
                    >
                      {element}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}