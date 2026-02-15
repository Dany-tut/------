import { useState, useRef, useEffect, useMemo, useCallback } from 'react';

// Категории выделения
export type SelectionCategory = 
  | 'territory' // Вся территория (серая)
  | 'building' // Здания (синяя)
  | 'social' // Садики и школы (фиолетовая)
  | 'greenery' // Зеленые зоны (зеленая)
  | 'sports'; // Спорт зоны и развлечения (сиреневая)

// Цвета для категорий выделения
const categoryColors: Record<SelectionCategory, { fill: string; stroke: string; badge: string; label: string; glow: string }> = {
  territory: { fill: 'rgba(108, 117, 125, 0.2)', stroke: 'rgb(108, 117, 125)', badge: 'rgb(108, 117, 125)', label: 'Вся территория', glow: 'rgba(108, 117, 125, 0.8)' }, // Серый
  building: { fill: 'rgba(59, 130, 246, 0.2)', stroke: 'rgb(59, 130, 246)', badge: 'rgb(59, 130, 246)', label: 'Здания', glow: 'rgba(59, 130, 246, 0.8)' }, // Синий
  social: { fill: 'rgba(128, 0, 128, 0.2)', stroke: 'rgb(128, 0, 128)', badge: 'rgb(128, 0, 128)', label: 'Садики и школы', glow: 'rgba(128, 0, 128, 0.8)' }, // Фиолетовый
  greenery: { fill: 'rgba(34, 197, 94, 0.2)', stroke: 'rgb(34, 197, 94)', badge: 'rgb(34, 197, 94)', label: 'Зеленые зоны', glow: 'rgba(34, 197, 94, 0.8)' }, // Зеленый
  sports: { fill: 'rgba(192, 0, 192, 0.2)', stroke: 'rgb(192, 0, 192)', badge: 'rgb(192, 0, 192)', label: 'Спорт зоны', glow: 'rgba(192, 0, 192, 0.8)' }, // Сиреневый
};

// Метки для категорий
const categoryLabels: Record<SelectionCategory, string> = {
  territory: 'Вся территория',
  building: 'Здания',
  social: 'Садики и школы',
  greenery: 'Зеленые зоны',
  sports: 'Спорт зоны',
};

// Полигональное выделение объекта
export type BuildingSelection = {
  id: string;
  points: Array<{ x: number; y: number }>; // Точки полигона
  comment?: string; // Комментарий к выделению
  category: SelectionCategory; // Категория выделения
};

interface BuildingSelectorProps {
  imageUrl: string;
  imageName: string;
  onSelectionsChange: (selections: BuildingSelection[]) => void;
  initialSelections?: BuildingSelection[];
}

export function BuildingSelector({
  imageUrl,
  imageName,
  onSelectionsChange,
  initialSelections = [],
}: BuildingSelectorProps) {
  // Валидация входных данных
  if (!imageUrl) {
    console.error('BuildingSelector: imageUrl не предоставлен');
    return (
      <div className="p-4 text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg">
        Ошибка: URL изображения не предоставлен
      </div>
    );
  }

  // Мемоизируем initialSelections для стабильности
  const stableInitialSelections = useMemo(() => {
    try {
      return initialSelections || [];
    } catch (error) {
      console.error('BuildingSelector: ошибка при мемоизации initialSelections:', error);
      return [];
    }
  }, [JSON.stringify(initialSelections)]);
  
  const [selections, setSelections] = useState<BuildingSelection[]>(stableInitialSelections);
  const [currentPolygon, setCurrentPolygon] = useState<Array<{ x: number; y: number }>>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNearFirstPoint, setIsNearFirstPoint] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<SelectionCategory>('building');
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [imageError, setImageError] = useState(false);

  // Загружаем изображение и определяем его размеры
  useEffect(() => {
    if (!imageUrl) {
      console.warn('BuildingSelector: imageUrl пустой');
      return;
    }

    const img = new Image();
    
    img.onload = () => {
      try {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
          imageRef.current = img;
        } else {
          console.warn('BuildingSelector: изображение загружено, но размеры некорректны');
        }
      } catch (error) {
        console.error('BuildingSelector: ошибка при обработке загруженного изображения:', error);
      }
    };
    
    img.onerror = (error) => {
      console.error('BuildingSelector: ошибка загрузки изображения:', imageUrl, error);
      // Устанавливаем дефолтные размеры, чтобы компонент не падал
      setImageSize({ width: 800, height: 600 });
    };
    
    try {
      img.src = imageUrl;
    } catch (error) {
      console.error('BuildingSelector: ошибка при установке src изображения:', error);
    }
  }, [imageUrl]);

  // Синхронизируем начальные выделения только один раз
  useEffect(() => {
    if (stableInitialSelections.length > 0 && selections.length === 0) {
      setSelections(stableInitialSelections);
    }
  }, []); // Пустой массив зависимостей - выполняется только при монтировании

  // Используем useRef для хранения последней версии callback и предыдущих selections
  const onSelectionsChangeRef = useRef(onSelectionsChange);
  const prevSelectionsRef = useRef<BuildingSelection[]>(selections);
  
  // Обновляем ref при изменении callback
  useEffect(() => {
    onSelectionsChangeRef.current = onSelectionsChange;
  }, [onSelectionsChange]);

  useEffect(() => {
    // Проверяем, действительно ли selections изменились
    const selectionsChanged = JSON.stringify(prevSelectionsRef.current) !== JSON.stringify(selections);
    
    if (selectionsChanged) {
      try {
        onSelectionsChangeRef.current(selections);
        prevSelectionsRef.current = selections;
      } catch (error) {
        console.error('BuildingSelector: ошибка при обновлении выделений:', error);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selections]); // Убираем onSelectionsChange из зависимостей, чтобы избежать бесконечного цикла

  // Получаем координаты относительно изображения
  const getImageCoordinates = (clientX: number, clientY: number) => {
    try {
      if (!containerRef.current) return null;
      const img = containerRef.current.querySelector('img');
      if (!img) return null;
      
      const imgRect = img.getBoundingClientRect();
      if (imgRect.width === 0 || imgRect.height === 0) return null;
      
      const imgWidth = imageSize.width || imgRect.width;
      const imgHeight = imageSize.height || imgRect.height;
      
      if (imgWidth === 0 || imgHeight === 0) return null;
      
      const scaleX = imgWidth / imgRect.width;
      const scaleY = imgHeight / imgRect.height;
      
      if (clientX < imgRect.left || clientX > imgRect.right ||
          clientY < imgRect.top || clientY > imgRect.bottom) {
        return null;
      }
      
      return {
        x: (clientX - imgRect.left) * scaleX,
        y: (clientY - imgRect.top) * scaleY,
      };
    } catch (error) {
      console.error('BuildingSelector: ошибка при получении координат:', error);
      return null;
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Игнорируем клики на интерактивных элементах (textarea, button и т.д.)
    const target = e.target as HTMLElement;
    if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.closest('textarea') || target.closest('button')) {
      return;
    }

    if (e.button !== 0) return;

    const coords = getImageCoordinates(e.clientX, e.clientY);
    if (!coords) return;

    if (!isDrawing) {
      // Начинаем новое выделение
      setIsDrawing(true);
      setCurrentPolygon([coords]);
      setSelectedId(null);
    } else {
      // Проверяем, не замкнулся ли контур (если точка близко к первой точке)
      if (currentPolygon.length >= 3) {
        const firstPoint = currentPolygon[0];
        const distance = Math.sqrt(
          Math.pow(coords.x - firstPoint.x, 2) + Math.pow(coords.y - firstPoint.y, 2)
        );
        
        // Если расстояние меньше 20 пикселей (на реальном изображении), замыкаем контур
        const threshold = 20 * (imageSize.width / 1000); // Масштабируем порог в зависимости от размера изображения
        
        if (distance < threshold) {
          // Замыкаем текущий полигон
          const closedPolygon = [...currentPolygon, currentPolygon[0]];
          const newSelection: BuildingSelection = {
            id: `building-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            points: closedPolygon,
            category: selectedCategory,
          };

          setSelections((prev) => [...prev, newSelection]);
          
          // Начинаем новое выделение сразу
          setCurrentPolygon([coords]);
          return;
        }
      }
      
      // Добавляем точку к текущему полигону
      setCurrentPolygon((prev) => [...prev, coords]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || currentPolygon.length === 0) return;

    const coords = getImageCoordinates(e.clientX, e.clientY);
    if (!coords) {
      setIsNearFirstPoint(false);
      return;
    }

    // Проверяем, близко ли к первой точке (для визуальной подсказки)
    if (currentPolygon.length >= 3) {
      const firstPoint = currentPolygon[0];
      const distance = Math.sqrt(
        Math.pow(coords.x - firstPoint.x, 2) + Math.pow(coords.y - firstPoint.y, 2)
      );
      const threshold = 20 * (imageSize.width / 1000);
      setIsNearFirstPoint(distance < threshold);
    } else {
      setIsNearFirstPoint(false);
    }

    // Обновляем последнюю точку для предпросмотра
    setCurrentPolygon((prev) => {
      if (prev.length === 0) return prev;
      const newPolygon = [...prev];
      newPolygon[newPolygon.length - 1] = coords;
      return newPolygon;
    });
  };

  const handleDoubleClick = () => {
    if (!isDrawing || currentPolygon.length < 3) return;

    // Завершаем полигон (замыкаем его)
    const closedPolygon = [...currentPolygon, currentPolygon[0]];
    const newSelection: BuildingSelection = {
      id: `building-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      points: closedPolygon,
      category: selectedCategory,
    };

    setSelections((prev) => [...prev, newSelection]);
    setIsDrawing(false);
    setCurrentPolygon([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Игнорируем события клавиатуры, если фокус на интерактивных элементах
    const target = e.target as HTMLElement;
    if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.closest('textarea') || target.closest('input')) {
      return;
    }

    if (e.key === 'Escape' && isDrawing) {
      // Отменяем текущее выделение
      setIsDrawing(false);
      setCurrentPolygon([]);
    } else if (e.key === 'Enter' && isDrawing && currentPolygon.length >= 3) {
      // Завершаем полигон по Enter
      handleDoubleClick();
    }
  };

  const handleCommentChange = useCallback((id: string, comment: string) => {
    setSelections((prev) =>
      prev.map((selection) =>
        selection.id === id ? { ...selection, comment } : selection
      )
    );
  }, []);

  const handleDelete = (id: string) => {
    setSelections((prev) => prev.filter((s) => s.id !== id));
  };

  const handleClearAll = () => {
    setSelections([]);
    setIsDrawing(false);
    setCurrentPolygon([]);
  };

  // Конвертируем координаты для отображения
  const getDisplayCoords = (points: Array<{ x: number; y: number }>) => {
    if (!containerRef.current) return null;
    const img = containerRef.current.querySelector('img');
    if (!img) return null;
    
    const imgRect = img.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();
    const imgWidth = imageSize.width || imgRect.width;
    const imgHeight = imageSize.height || imgRect.height;
    
    const scaleX = imgRect.width / imgWidth;
    const scaleY = imgRect.height / imgHeight;

    return points.map((point) => ({
      x: point.x * scaleX + (imgRect.left - containerRect.left),
      y: point.y * scaleY + (imgRect.top - containerRect.top),
    }));
  };

  // Проверяем, находится ли точка внутри полигона (для удаления)
  const isPointInPolygon = (point: { x: number; y: number }, polygon: Array<{ x: number; y: number }>) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;
      
      const intersect = ((yi > point.y) !== (yj > point.y)) &&
        (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Выделение объектов на генплане
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Выберите категорию выделения, затем кликните по изображению, чтобы начать выделение. 
            Добавляйте точки, кликая по контуру объекта. Двойной клик или Enter завершает выделение. Esc отменяет текущее выделение.
          </p>
        </div>
      </div>

      {/* Выбор категории выделения */}
      <div className="flex items-center justify-between gap-2 p-3 bg-gray-50 dark:bg-[#0A0A0A] rounded-lg border border-gray-200 dark:border-[#1A1A1A]">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-2">Категория:</span>
          <div className="flex gap-2 flex-wrap">
            {(['territory', 'building', 'social', 'greenery', 'sports'] as SelectionCategory[]).map((category) => {
              const colors = categoryColors[category];
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`
                    flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all
                    ${isActive ? '' : 'hover:opacity-80'}
                  `}
                  style={{
                    backgroundColor: isActive ? colors.badge : 'transparent',
                    color: isActive ? 'white' : colors.badge,
                    borderColor: colors.badge,
                    borderWidth: isActive ? '3px' : '2px',
                    borderStyle: 'solid',
                    outline: 'none',
                    boxShadow: isActive ? `0 0 0 2px ${colors.badge}` : 'none',
                  }}
                  title={categoryLabels[category]}
                >
                  <div
                    className="w-4 h-4 rounded flex-shrink-0"
                    style={{ backgroundColor: colors.badge }}
                  />
                  <span className="whitespace-nowrap">{categoryLabels[category]}</span>
                </button>
              );
            })}
          </div>
        </div>
        {selections.length > 0 && (
          <button
            onClick={handleClearAll}
            className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm whitespace-nowrap flex-shrink-0"
          >
            Очистить все
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className="relative border border-gray-300 dark:border-[#1A1A1A] rounded-lg overflow-hidden bg-gray-100 dark:bg-[#111111] flex items-center justify-center"
        style={{ maxHeight: '600px', minHeight: '400px', height: '600px' }}
        onMouseDown={(e) => {
          // Проверяем, не кликнули ли на интерактивный элемент
          const target = e.target as HTMLElement;
          if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'BUTTON' || 
              target.closest('textarea') || target.closest('input') || target.closest('button')) {
            return;
          }
          handleMouseDown(e);
        }}
        onMouseMove={handleMouseMove}
        onDoubleClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'BUTTON' || 
              target.closest('textarea') || target.closest('input') || target.closest('button')) {
            return;
          }
          handleDoubleClick();
        }}
        onKeyDown={handleKeyDown}
        tabIndex={isDrawing ? 0 : -1}
      >
        <img
          src={imageUrl}
          alt={imageName}
          className="max-w-full max-h-full object-contain"
          style={{ display: 'block', userSelect: 'none', pointerEvents: 'none' }}
          onError={(e) => {
            console.error('BuildingSelector: ошибка загрузки изображения в img теге:', imageUrl);
            // Показываем placeholder вместо падения компонента
            e.currentTarget.style.display = 'none';
          }}
          onLoad={(e) => {
            // Убеждаемся, что изображение загружено
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
            }
          }}
        />

        {/* SVG overlay для выделений */}
        <svg
          className="absolute top-0 left-0 pointer-events-none"
          style={{ 
            zIndex: 10,
            width: '100%',
            height: '100%',
            top: 0,
            left: 0,
          }}
        >
          {/* Существующие выделения */}
          {selections.map((selection, selectionIndex) => {
            const displayPoints = getDisplayCoords(selection.points);
            if (!displayPoints || displayPoints.length < 2) return null;

            // Находим центр для кнопки удаления и номера
            const centerX = displayPoints.reduce((sum, p) => sum + p.x, 0) / displayPoints.length;
            const centerY = displayPoints.reduce((sum, p) => sum + p.y, 0) / displayPoints.length;

            const pathData = displayPoints.map((p, i) => 
              `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
            ).join(' ') + ' Z';

            const buildingNumber = selectionIndex + 1;

            const colors = categoryColors[selection.category || 'building'];
            
            return (
              <g key={selection.id}>
                {/* Тень для полигона */}
                <path
                  d={pathData}
                  fill={colors.fill}
                  stroke="rgba(0, 0, 0, 0.5)"
                  strokeWidth="5"
                  strokeDasharray="4 4"
                  opacity="0.4"
                />
                {/* Основной полигон - мягкое отображение для завершенных выделений */}
                <path
                  d={pathData}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                {/* Точки полигона */}
                {displayPoints.map((point, idx) => (
                  <circle
                    key={idx}
                    cx={point.x}
                    cy={point.y}
                    r="3"
                    fill={colors.stroke}
                    stroke="white"
                    strokeWidth="1.5"
                  />
                ))}
                {/* Номер объекта - тень */}
                <circle
                  cx={centerX + 1}
                  cy={centerY - 24}
                  r="16"
                  fill="rgba(0, 0, 0, 0.3)"
                  opacity="0.4"
                />
                {/* Номер объекта - фон */}
                <circle
                  cx={centerX}
                  cy={centerY - 25}
                  r="16"
                  fill={colors.badge}
                  stroke="white"
                  strokeWidth="2"
                />
                {/* Номер здания - текст */}
                <text
                  x={centerX}
                  y={centerY - 25}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                  fontSize="14"
                  fontWeight="bold"
                  fontFamily="Arial, sans-serif"
                  style={{ 
                    pointerEvents: 'none', 
                    userSelect: 'none',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.8)',
                  }}
                >
                  {buildingNumber}
                </text>
                {/* Кнопка удаления - сглаженный квадрат */}
                <foreignObject
                  x={centerX - 12}
                  y={centerY + 5}
                  width="24"
                  height="24"
                >
                  <div className="flex items-center justify-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isDrawing) {
                          handleDelete(selection.id);
                        }
                      }}
                      disabled={isDrawing}
                      className="w-6 h-6 bg-red-600 text-white rounded-md text-xs hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                      style={{ pointerEvents: isDrawing ? 'none' : 'auto' }}
                      title={isDrawing ? 'Завершите выделение, чтобы удалить' : 'Удалить выделение'}
                    >
                      ✕
                    </button>
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {/* Текущее выделение (во время рисования) */}
          {isDrawing && currentPolygon.length > 0 && (() => {
            const displayPoints = getDisplayCoords(currentPolygon);
            if (!displayPoints || displayPoints.length === 0) return null;

            const pathData = displayPoints.map((p, i) => 
              `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
            ).join(' ');

            // Первая точка для подсветки при приближении
            const firstDisplayPoint = displayPoints[0];
            const currentColors = categoryColors[selectedCategory];
            const closeColor = "rgb(34, 197, 94)";

            return (
              <g>
                {/* Тень для текущего полигона */}
                <path
                  d={pathData}
                  fill="none"
                  stroke="rgba(0, 0, 0, 0.5)"
                  strokeWidth="6"
                  strokeDasharray="4 4"
                  opacity="0.4"
                />
                {/* Основной полигон со свечением - яркое для активного выделения */}
                <path
                  d={pathData}
                  fill="none"
                  stroke={isNearFirstPoint ? closeColor : currentColors.stroke}
                  strokeWidth={isNearFirstPoint ? "4" : "3"}
                  strokeDasharray="4 4"
                  style={{
                    filter: `drop-shadow(0 0 8px ${isNearFirstPoint ? closeColor : currentColors.glow}) drop-shadow(0 0 12px ${isNearFirstPoint ? closeColor : currentColors.glow}) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.6))`,
                  }}
                />
                {/* Точки текущего полигона */}
                {displayPoints.map((point, idx) => (
                  <circle
                    key={idx}
                    cx={point.x}
                    cy={point.y}
                    r={idx === 0 && isNearFirstPoint ? "6" : "5"}
                    fill={idx === 0 && isNearFirstPoint ? closeColor : currentColors.stroke}
                    stroke="white"
                    strokeWidth="2"
                    style={{
                      filter: `drop-shadow(0 0 4px ${idx === 0 && isNearFirstPoint ? closeColor : currentColors.glow})`,
                    }}
                  />
                ))}
                {/* Подсветка первой точки при приближении */}
                {isNearFirstPoint && firstDisplayPoint && (
                  <circle
                    cx={firstDisplayPoint.x}
                    cy={firstDisplayPoint.y}
                    r="10"
                    fill="none"
                    stroke="rgb(34, 197, 94)"
                    strokeWidth="2"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Список выделений с комментариями */}
      {selections.length > 0 && (
        <div className="space-y-3 relative z-0">
          <div className="text-sm text-gray-600 dark:text-gray-400 sticky top-0 bg-gray-50 dark:bg-black py-2 z-10">
            Выделено объектов: <span className="font-semibold text-gray-900 dark:text-white">{selections.length}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 relative z-0">
            {selections.map((selection, idx) => {
              const colors = categoryColors[selection.category || 'building'];
              const categoryLabel = categoryLabels[selection.category || 'building'];
              return (
              <div key={selection.id} className="p-3 bg-gray-50 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#1A1A1A]">
                <div className="flex items-center justify-between mb-2 gap-3">
                  <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
                    <span 
                      className="w-7 h-7 text-white rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                      style={{ backgroundColor: colors.badge }}
                    >
                      {idx + 1}
                    </span>
                    <span className={`text-sm font-medium whitespace-nowrap ${colors.text}`}>
                      {categoryLabel} {idx + 1}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(selection.id)}
                    className="text-red-600 dark:text-red-400 hover:text-red-700 text-sm whitespace-nowrap flex-shrink-0"
                  >
                    Удалить
                  </button>
                </div>
                <div 
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={{ position: 'relative', zIndex: 1 }}
                >
                  <textarea
                    value={selection.comment || ''}
                    onChange={(e) => {
                      e.stopPropagation();
                      const value = e.target.value;
                      handleCommentChange(selection.id, value);
                    }}
                    onFocus={(e) => {
                      e.stopPropagation();
                      // Останавливаем рисование, если оно активно
                      if (isDrawing) {
                        setIsDrawing(false);
                        setCurrentPolygon([]);
                      }
                    }}
                    onBlur={(e) => {
                      e.stopPropagation();
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                    }}
                    onKeyUp={(e) => {
                      e.stopPropagation();
                    }}
                    onKeyPress={(e) => {
                      e.stopPropagation();
                    }}
                    onInput={(e) => {
                      e.stopPropagation();
                    }}
                    placeholder={`Добавьте комментарий к ${categoryLabel.toLowerCase()} (материалы, цвет, особенности и т.д.)`}
                    rows={2}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2"
                    style={{ 
                      pointerEvents: 'auto',
                      borderColor: colors.stroke,
                      focusRingColor: colors.badge,
                    }}
                    autoFocus={false}
                  />
                </div>
              </div>
            );
            })}
          </div>
        </div>
      )}

      {selections.length === 0 && !isDrawing && (
        <div className="text-sm text-gray-500 dark:text-gray-400 italic">
          Кликните по изображению, чтобы начать выделение здания лассо
        </div>
      )}

      {isDrawing && (
        <div className="text-sm">
          {isNearFirstPoint ? (
            <span className="text-green-600 dark:text-green-400 font-semibold">
              ✓ Кликните здесь, чтобы замкнуть контур и начать следующее выделение
            </span>
          ) : (
            <span className="text-blue-600 dark:text-blue-400">
              Рисование... Кликните для добавления точки. Замкните контур, кликнув рядом с первой точкой — автоматически начнется выделение следующего здания. Двойной клик или Enter для завершения. Esc для отмены.
            </span>
          )}
        </div>
      )}
    </div>
  );
}