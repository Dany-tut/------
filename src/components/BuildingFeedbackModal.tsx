import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { ImageAnalysisResult } from '@/types/buildingAnalysis';
import type { AnalysisFeedback, AnalysisStatus } from '@/types/analysisFeedback';
import { Card } from './Card';

interface BuildingFeedbackModalProps {
  result: ImageAnalysisResult;
  feedback: AnalysisFeedback | null;
  onFeedbackChange: (feedback: AnalysisFeedback) => void;
  onStatusChange: (status: AnalysisStatus) => void;
  onSave: () => void;
  onClose: () => void;
  isSaving: boolean;
  buildingId?: string;
  selectionId?: string;
}

export function BuildingFeedbackModal({
  result,
  feedback,
  onFeedbackChange,
  onStatusChange,
  onSave,
  onClose,
  isSaving,
  buildingId,
  selectionId,
}: BuildingFeedbackModalProps) {
  const [editingField, setEditingField] = useState<{ field: string; isRange: boolean } | null>(null);
  const [rangeValue, setRangeValue] = useState<{ min: string; max: string }>({ min: '', max: '' });
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; name: string } | null>(null);

  // Находим здание для обратной связи
  const building = buildingId ? result.buildings.find(b => b.id === buildingId) : null;
  const buildingIndex = building ? result.buildings.findIndex(b => b.id === buildingId) : -1;
  const selectionPreview = selectionId ? result.selections?.find(s => s.selectionId === selectionId) : null;
  
  // Получаем текущие корректировки для здания
  const buildingCorrections = feedback?.corrections?.buildings?.find(b => b.buildingId === buildingId);
  const corrections = buildingCorrections?.corrections || (building ? {
    category: building.category,
    socialType: building.socialType,
    color: building.color,
    height: building.height,
    materials: building.materials,
    facadeDetailLevel: building.facadeDetailLevel,
    courtyardDetailLevel: building.courtyardDetailLevel,
    area: building.area,
  } : null);

  const updateCorrection = (field: string, value: any) => {
    if (!feedback || !buildingId || !corrections) return;

    const updatedCorrections = {
      ...corrections,
      [field]: value,
    };

    const existingBuildingIndex = feedback.corrections?.buildings?.findIndex(b => b.buildingId === buildingId) ?? -1;
    const updatedBuildings = existingBuildingIndex >= 0
      ? feedback.corrections!.buildings!.map((b, idx) => 
          idx === existingBuildingIndex 
            ? { ...b, corrections: updatedCorrections }
            : b
        )
      : [...(feedback.corrections?.buildings || []), {
          buildingId,
          corrections: updatedCorrections,
          notes: buildingCorrections?.notes || '',
        }];

    onFeedbackChange({
      ...feedback,
      corrections: {
        ...feedback.corrections,
        buildings: updatedBuildings,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNumberEdit = (field: string, currentValue: number | { min: number; max: number } | undefined, isRange: boolean) => {
    if (isRange) {
      if (typeof currentValue === 'object' && currentValue !== null) {
        setRangeValue({ min: String(currentValue.min), max: String(currentValue.max) });
      } else if (typeof currentValue === 'number') {
        setRangeValue({ min: String(currentValue), max: String(currentValue) });
      } else {
        setRangeValue({ min: '', max: '' });
      }
      setEditingField({ field, isRange: true });
    } else {
      setEditingField({ field, isRange: false });
    }
  };

  const saveNumberEdit = (field: string) => {
    if (!editingField) return;

    if (editingField.isRange) {
      const min = parseFloat(rangeValue.min);
      const max = parseFloat(rangeValue.max);
      if (!isNaN(min) && !isNaN(max) && min <= max) {
        if (field === 'floors' || field === 'estimatedHeight') {
          updateCorrection('height', {
            ...corrections?.height,
            [field]: { min, max },
          });
        } else {
          updateCorrection(field, { min, max });
        }
      }
    } else {
      const value = parseFloat(rangeValue.min);
      if (!isNaN(value)) {
        if (field === 'floors' || field === 'estimatedHeight') {
          updateCorrection('height', {
            ...corrections?.height,
            [field]: value,
          });
        } else {
          updateCorrection(field, value);
        }
      }
    }

    setEditingField(null);
    setRangeValue({ min: '', max: '' });
  };

  const formatValue = (value: number | { min: number; max: number } | undefined): string => {
    if (value === undefined) return 'Не указано';
    if (typeof value === 'number') return String(value);
    return `${value.min}-${value.max}`;
  };

  // Закрытие модального окна изображения по клавише Esc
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
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-[9999]" onClick={onClose}>
      <div
        className="bg-white dark:bg-[#0A0A0A] max-w-6xl w-full max-h-[90vh] overflow-y-auto hide-scrollbar rounded-lg p-6 pb-24 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Обратная связь: {building ? `Здание ${buildingIndex + 1}` : result.imageName}
        </h2>

        {/* Превью изображений */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Превью конкретного здания */}
          {selectionPreview?.previewUrl && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Превью здания</h3>
              <img
                src={selectionPreview.previewUrl}
                alt="Превью здания"
                className="w-full h-48 object-contain rounded-lg border border-gray-200 dark:border-[#1A1A1A] bg-gray-100 dark:bg-[#111111] cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => setEnlargedImage({ url: selectionPreview.previewUrl!, name: `Превью здания ${buildingIndex + 1}` })}
                title="Кликните для просмотра в полном размере"
              />
            </div>
          )}
          
          {/* Превью всей фотографии */}
          {result.imageUrl && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Вся фотография</h3>
              <img
                src={result.imageUrl}
                alt={result.imageName}
                className="w-full h-48 object-contain rounded-lg border border-gray-200 dark:border-[#1A1A1A] bg-gray-100 dark:bg-[#111111] cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => setEnlargedImage({ url: result.imageUrl!, name: result.imageName || 'Вся фотография' })}
                title="Кликните для просмотра в полном размере"
              />
            </div>
          )}
        </div>

        {/* Статус проверки */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
            Статус проверки
          </label>
          <div className="flex gap-2 flex-wrap">
            {(['pending', 'approved', 'needs_correction', 'corrected'] as AnalysisStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => onStatusChange(status)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  feedback?.status === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1A1A1A]'
                }`}
              >
                {status === 'pending' && 'Ожидает проверки'}
                {status === 'approved' && 'Одобрено'}
                {status === 'needs_correction' && 'Требует исправления'}
                {status === 'corrected' && 'Исправлено'}
              </button>
            ))}
          </div>
        </div>

        {/* Редактирование показателей здания */}
        {building && corrections && (
          <Card className="p-4 mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Показатели здания {buildingIndex + 1}
            </h3>

            <div className="space-y-4">
              {/* Тип здания */}
              <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">Тип здания</label>
                <select
                  value={corrections.category || building.category || 'building'}
                  onChange={(e) => {
                    e.stopPropagation();
                    const newCategory = e.target.value;
                    updateCorrection('category', newCategory);
                    // Если выбран социальный объект, устанавливаем socialType по умолчанию
                    if (newCategory === 'social' && !corrections.socialType && !building.socialType) {
                      updateCorrection('socialType', 'school');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                >
                  <option value="building">Здание</option>
                  <option value="social">Школа / Детский сад</option>
                  <option value="commercial">Коммерция</option>
                  <option value="parking">Парковка</option>
                  <option value="sports">Спорт зона</option>
                  <option value="playground">Детская площадка</option>
                  <option value="pool">Бассейн</option>
                  <option value="fountain">Фонтан</option>
                  <option value="park">Парк</option>
                  <option value="greenery">Зеленая зона</option>
                </select>
                {/* Дополнительный селектор для социальных объектов */}
                {(corrections.category === 'social' || building.category === 'social') && (
                  <div className="mt-2">
                    <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Подтип</label>
                    <select
                      value={corrections.socialType || building.socialType || 'school'}
                      onChange={(e) => {
                        e.stopPropagation();
                        updateCorrection('socialType', e.target.value);
                        // Убеждаемся, что category установлен в 'social'
                        updateCorrection('category', 'social');
                      }}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                    >
                      <option value="school">Школа</option>
                      <option value="kindergarten">Детский сад</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Этажность */}
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                <div className="flex-1">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">Этажность</label>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    AI определил: {building.height?.floors || 'Не указано'} этажей
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {editingField?.field === 'floors' ? (
                    <div className="flex items-center gap-2">
                      {editingField.isRange ? (
                        <>
                          <input
                            type="number"
                            value={rangeValue.min}
                            onChange={(e) => {
                              e.stopPropagation();
                              setRangeValue({ ...rangeValue, min: e.target.value });
                            }}
                            onFocus={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                            placeholder="От"
                            style={{ pointerEvents: 'auto' }}
                          />
                          <span className="text-gray-600 dark:text-gray-400">-</span>
                          <input
                            type="number"
                            value={rangeValue.max}
                            onChange={(e) => {
                              e.stopPropagation();
                              setRangeValue({ ...rangeValue, max: e.target.value });
                            }}
                            onFocus={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                            placeholder="До"
                            style={{ pointerEvents: 'auto' }}
                          />
                        </>
                      ) : (
                        <input
                          type="number"
                          value={rangeValue.min}
                          onChange={(e) => {
                            e.stopPropagation();
                            setRangeValue({ min: e.target.value, max: e.target.value });
                          }}
                          onFocus={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                          style={{ pointerEvents: 'auto' }}
                        />
                      )}
                      <button
                        onClick={() => saveNumberEdit('floors')}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatValue(corrections.height?.floors)}
                      </span>
                      <button
                        onClick={() => handleNumberEdit('floors', corrections.height?.floors, false)}
                        className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                      >
                        Изменить
                      </button>
                      <button
                        onClick={() => handleNumberEdit('floors', corrections.height?.floors, true)}
                        className="px-2 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                      >
                        Промежуток
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Площадь */}
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                <div className="flex-1">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">Площадь (м²)</label>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    AI определил: {building.area} м²
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {editingField?.field === 'area' ? (
                    <div className="flex items-center gap-2">
                      {editingField.isRange ? (
                        <>
                          <input
                            type="number"
                            value={rangeValue.min}
                            onChange={(e) => {
                              e.stopPropagation();
                              setRangeValue({ ...rangeValue, min: e.target.value });
                            }}
                            onFocus={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="w-24 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                            placeholder="От"
                            style={{ pointerEvents: 'auto' }}
                          />
                          <span className="text-gray-600 dark:text-gray-400">-</span>
                          <input
                            type="number"
                            value={rangeValue.max}
                            onChange={(e) => {
                              e.stopPropagation();
                              setRangeValue({ ...rangeValue, max: e.target.value });
                            }}
                            onFocus={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="w-24 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                            placeholder="До"
                            style={{ pointerEvents: 'auto' }}
                          />
                        </>
                      ) : (
                        <input
                          type="number"
                          value={rangeValue.min}
                          onChange={(e) => {
                            e.stopPropagation();
                            setRangeValue({ min: e.target.value, max: e.target.value });
                          }}
                          onFocus={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="w-24 px-2 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                          style={{ pointerEvents: 'auto' }}
                        />
                      )}
                      <button
                        onClick={() => saveNumberEdit('area')}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatValue(corrections.area)} м²
                      </span>
                      <button
                        onClick={() => handleNumberEdit('area', corrections.area, false)}
                        className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                      >
                        Изменить
                      </button>
                      <button
                        onClick={() => handleNumberEdit('area', corrections.area, true)}
                        className="px-2 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700"
                      >
                        Промежуток
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Цвет */}
              <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">Цвет</label>
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded border border-gray-300 dark:border-[#1A1A1A]"
                    style={{ backgroundColor: corrections.color?.primary || building.color.primary }}
                  />
                  <input
                    type="text"
                    value={corrections.color?.primary || building.color.primary}
                    onChange={(e) => {
                      e.stopPropagation();
                      updateCorrection('color', { ...corrections.color, primary: e.target.value });
                    }}
                    onFocus={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 px-3 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                    placeholder="Основной цвет"
                    style={{ pointerEvents: 'auto' }}
                  />
                </div>
              </div>

              {/* Материалы */}
              <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">Материалы</label>
                <div className="space-y-2">
                  {(corrections.materials || building.materials).map((material, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={material.name}
                        onChange={(e) => {
                          e.stopPropagation();
                          const updated = [...(corrections.materials || building.materials)];
                          updated[idx] = { ...material, name: e.target.value };
                          updateCorrection('materials', updated);
                        }}
                        onFocus={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 px-3 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                        style={{ pointerEvents: 'auto' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Уровни проработки */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                  <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">Фасад</label>
                  <select
                    value={corrections.facadeDetailLevel || building.facadeDetailLevel}
                    onChange={(e) => updateCorrection('facadeDetailLevel', e.target.value)}
                    className="w-full px-3 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                  >
                    <option value="low">Низкий</option>
                    <option value="medium">Средний</option>
                    <option value="high">Высокий</option>
                    <option value="very_high">Очень высокий</option>
                  </select>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg">
                  <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">Двор</label>
                  <select
                    value={corrections.courtyardDetailLevel || building.courtyardDetailLevel}
                    onChange={(e) => updateCorrection('courtyardDetailLevel', e.target.value)}
                    className="w-full px-3 py-1 text-sm border border-gray-300 dark:border-[#1A1A1A] rounded bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
                  >
                    <option value="low">Низкий</option>
                    <option value="medium">Средний</option>
                    <option value="high">Высокий</option>
                    <option value="very_high">Очень высокий</option>
                  </select>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Заметки */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
            Заметки и комментарии
          </label>
          <textarea
            value={buildingCorrections?.notes || ''}
            onChange={(e) => {
              e.stopPropagation();
              if (!feedback || !buildingId) return;
              const existingBuildingIndex = feedback.corrections?.buildings?.findIndex(b => b.buildingId === buildingId) ?? -1;
              const updatedBuildings = existingBuildingIndex >= 0
                ? feedback.corrections!.buildings!.map((b, idx) => 
                    idx === existingBuildingIndex ? { ...b, notes: e.target.value } : b
                  )
                : [...(feedback.corrections?.buildings || []), {
                    buildingId,
                    corrections: corrections || {},
                    notes: e.target.value,
                  }];

              onFeedbackChange({
                ...feedback,
                corrections: {
                  ...feedback.corrections,
                  buildings: updatedBuildings,
                },
                updatedAt: new Date().toISOString(),
              });
            }}
            onFocus={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onKeyUp={(e) => e.stopPropagation()}
            onKeyPress={(e) => e.stopPropagation()}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white"
            placeholder="Добавьте заметки по зданию..."
            style={{ pointerEvents: 'auto' }}
          />
        </div>

        {/* Фиксированные кнопки с блюром */}
        <div className="sticky bottom-0 left-0 right-0 px-6 py-4 -mx-6 -mb-6 mt-6 z-10">
          {/* Blur подложка для кнопок */}
          <div 
            className="absolute pointer-events-none"
            style={{
              top: '-24px',
              left: '-24px',
              right: '-24px',
              bottom: '-24px',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              backgroundColor: 'rgba(249, 250, 251, 0.8)',
              maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              zIndex: -1,
            }}
          />
          {/* Темная тема для блюра */}
          <div 
            className="absolute pointer-events-none dark:block hidden"
            style={{
              top: '-24px',
              left: '-24px',
              right: '-24px',
              bottom: '-24px',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              zIndex: -1,
            }}
          />
          <div className="flex gap-3 w-full relative z-10">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-400 rounded-lg text-gray-900 dark:text-white bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] disabled:opacity-50"
              disabled={isSaving}
            >
              Отмена
            </button>
            <button
              onClick={onSave}
              disabled={isSaving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Сохранение...' : 'Сохранить обратную связь'}
            </button>
          </div>
        </div>
      </div>

      {/* Модальное окно для просмотра изображения в полном размере */}
      {enlargedImage && createPortal(
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 dark:bg-black/90 p-4"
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="absolute bottom-4 left-4 right-4 bg-black/70 dark:bg-black/80 text-white px-4 py-2 rounded-lg text-sm text-center">
              {enlargedImage.name}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
