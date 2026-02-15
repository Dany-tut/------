import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Rect, Text, Transformer, Circle } from 'react-konva';

interface BBox {
  id: string;
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  category?: string;
  label?: string;
}

interface InteractiveBBoxEditorProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  displayWidth: number;
  displayHeight: number;
  buildings: any[];
  facadeElements?: {
    windows?: any[];
    doors?: any[];
    balconies?: any[];
  };
  onBBoxChange: (buildingIndex: number, bbox: { xmin: number; ymin: number; xmax: number; ymax: number }) => void;
  onBBoxSelect?: (buildingIndex: number | null) => void;
  editable?: boolean;
  showFacadeElements?: boolean;
}

export function InteractiveBBoxEditor({
  imageUrl,
  imageWidth,
  imageHeight,
  displayWidth,
  displayHeight,
  buildings,
  facadeElements,
  onBBoxChange,
  onBBoxSelect,
  editable = true,
  showFacadeElements = true,
}: InteractiveBBoxEditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const transformerRef = useRef<any>(null);
  const stageRef = useRef<any>(null);

  // Масштаб для преобразования координат
  const scaleX = displayWidth / imageWidth;
  const scaleY = displayHeight / imageHeight;

  // Преобразуем bbox в формат Konva (x, y, width, height)
  // Поддерживаем координаты как в пикселях, так и в процентах
  const getKonvaRect = (bbox: BBox, isPercentage = false) => {
    let x, y, width, height;
    if (isPercentage) {
      // Координаты в процентах (0-100)
      x = (bbox.xmin / 100) * displayWidth;
      y = (bbox.ymin / 100) * displayHeight;
      width = ((bbox.xmax - bbox.xmin) / 100) * displayWidth;
      height = ((bbox.ymax - bbox.ymin) / 100) * displayHeight;
    } else {
      // Координаты в пикселях
      x = bbox.xmin * scaleX;
      y = bbox.ymin * scaleY;
      width = (bbox.xmax - bbox.xmin) * scaleX;
      height = (bbox.ymax - bbox.ymin) * scaleY;
    }
    return { x, y, width, height };
  };

  // Преобразуем координаты Konva обратно в bbox
  const getBBoxFromKonva = (x: number, y: number, width: number, height: number) => {
    return {
      xmin: Math.max(0, Math.round(x / scaleX)),
      ymin: Math.max(0, Math.round(y / scaleY)),
      xmax: Math.min(imageWidth, Math.round((x + width) / scaleX)),
      ymax: Math.min(imageHeight, Math.round((y + height) / scaleY)),
    };
  };

  // Цвета для разных категорий
  const getCategoryColor = (category?: string) => {
    const colors: Record<string, { fill: string; stroke: string }> = {
      building: { fill: 'rgba(59, 130, 246, 0.2)', stroke: 'rgb(59, 130, 246)' },
      territory: { fill: 'rgba(108, 117, 125, 0.2)', stroke: 'rgb(108, 117, 125)' },
      social: { fill: 'rgba(128, 0, 128, 0.2)', stroke: 'rgb(128, 0, 128)' },
      greenery: { fill: 'rgba(34, 197, 94, 0.2)', stroke: 'rgb(34, 197, 94)' },
      sports: { fill: 'rgba(192, 0, 192, 0.2)', stroke: 'rgb(192, 0, 192)' },
      'жилой дом': { fill: 'rgba(59, 130, 246, 0.2)', stroke: 'rgb(59, 130, 246)' },
      'жилой квартал': { fill: 'rgba(59, 130, 246, 0.3)', stroke: 'rgb(59, 130, 246)' },
      школа: { fill: 'rgba(128, 0, 128, 0.2)', stroke: 'rgb(128, 0, 128)' },
      'детский сад': { fill: 'rgba(128, 0, 128, 0.2)', stroke: 'rgb(128, 0, 128)' },
      коммерция: { fill: 'rgba(255, 165, 0, 0.2)', stroke: 'rgb(255, 165, 0)' },
      офис: { fill: 'rgba(255, 165, 0, 0.2)', stroke: 'rgb(255, 165, 0)' },
    };
    return colors[category || ''] || colors.building;
  };

  // Обновляем transformer при изменении выбранного элемента
  useEffect(() => {
    if (selectedId && transformerRef.current && stageRef.current) {
      const selectedNode = stageRef.current.findOne(`.${selectedId}`);
      if (selectedNode) {
        transformerRef.current.nodes([selectedNode]);
        transformerRef.current.getLayer().batchDraw();
      } else {
        transformerRef.current.nodes([]);
        transformerRef.current.getLayer().batchDraw();
      }
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
      if (transformerRef.current.getLayer()) {
        transformerRef.current.getLayer().batchDraw();
      }
    }
  }, [selectedId]);

  const handleRectClick = (e: any, index: number) => {
    e.cancelBubble = true;
    if (editable) {
      const id = `bbox-${index}`;
      setSelectedId(id);
      if (onBBoxSelect) {
        onBBoxSelect(index);
      }
    }
  };

  const handleRectDragEnd = (e: any, index: number) => {
    const node = e.target;
    const { x, y, width, height } = node;
    const bbox = getBBoxFromKonva(x, y, width, height);
    onBBoxChange(index, bbox);
  };

  const handleTransformEnd = (e: any, index: number) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Сбрасываем масштаб и применяем к размерам
    node.scaleX(1);
    node.scaleY(1);

    const newWidth = Math.max(5, node.width() * scaleX);
    const newHeight = Math.max(5, node.height() * scaleY);

    const bbox = getBBoxFromKonva(node.x(), node.y(), newWidth, newHeight);
    onBBoxChange(index, bbox);
  };

  return (
    <div className="relative" style={{ width: displayWidth, height: displayHeight }}>
      <img
        src={imageUrl}
        alt=""
        style={{ position: 'absolute', top: 0, left: 0, width: displayWidth, height: displayHeight, objectFit: 'contain' }}
      />
      <Stage
        ref={stageRef}
        width={displayWidth}
        height={displayHeight}
        style={{ position: 'absolute', top: 0, left: 0 }}
        onClick={(e) => {
          // Клик на пустом месте - снимаем выделение
          if (e.target === e.target.getStage()) {
            setSelectedId(null);
            if (onBBoxSelect) {
              onBBoxSelect(null);
            }
          }
        }}
      >
        <Layer>
          {/* Визуализация зданий */}
          {buildings.map((building, index) => {
            if (!building.bbox) return null;

            // Определяем, в процентах ли координаты (если xmax > 100, скорее всего пиксели)
            const isPercentage = building.bbox.xmax <= 100 && building.bbox.ymax <= 100;

            const bbox: BBox = {
              id: `bbox-${index}`,
              xmin: building.bbox.xmin || 0,
              ymin: building.bbox.ymin || 0,
              xmax: building.bbox.xmax || 0,
              ymax: building.bbox.ymax || 0,
              category: building.category || building.type,
              label: building.type || building.category || `Здание ${index + 1}`,
            };

            const rect = getKonvaRect(bbox, isPercentage);
            const colors = getCategoryColor(bbox.category);

            // Собираем информацию о здании для отображения
            const buildingInfo = [
              building.floors ? `${building.floors} эт.` : '',
              building.windows ? `${building.windows} окон` : '',
              building.height ? `${building.height}м` : '',
            ].filter(Boolean).join(' • ');

            return (
              <React.Fragment key={`building-${index}`}>
                <Rect
                  name={`bbox-${index}`}
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.height}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={2}
                  dash={[4, 4]}
                  draggable={editable}
                  onClick={(e) => handleRectClick(e, index)}
                  onDragEnd={(e) => handleRectDragEnd(e, index)}
                  onTransformEnd={(e) => handleTransformEnd(e, index)}
                />
                <Text
                  x={rect.x + 5}
                  y={rect.y + 15}
                  text={`${bbox.label || `Здание ${index + 1}`}${buildingInfo ? ` • ${buildingInfo}` : ''}`}
                  fontSize={11}
                  fontStyle="bold"
                  fill={colors.stroke}
                  listening={false}
                  padding={4}
                  fillEnabled={true}
                  fill="rgba(255, 255, 255, 0.8)"
                />

                {/* Визуализация окон здания */}
                {showFacadeElements && building.windowsDetails && building.windowsDetails.length > 0 && (
                  <>
                    {building.windowsDetails.map((window: any, winIdx: number) => {
                      if (!window.bbox) return null;
                      const winIsPercentage = window.bbox.xmax <= 100 && window.bbox.ymax <= 100;
                      const winBbox: BBox = {
                        id: `window-${index}-${winIdx}`,
                        xmin: window.bbox.xmin || 0,
                        ymin: window.bbox.ymin || 0,
                        xmax: window.bbox.xmax || 0,
                        ymax: window.bbox.ymax || 0,
                      };
                      const winRect = getKonvaRect(winBbox, winIsPercentage);
                      return (
                        <Rect
                          key={`window-${index}-${winIdx}`}
                          x={winRect.x}
                          y={winRect.y}
                          width={winRect.width}
                          height={winRect.height}
                          fill="rgba(255, 255, 0, 0.15)"
                          stroke="rgba(255, 255, 0, 0.8)"
                          strokeWidth={1}
                          listening={false}
                        />
                      );
                    })}
                  </>
                )}

                {/* Визуализация дверей здания */}
                {showFacadeElements && building.doorsDetails && building.doorsDetails.length > 0 && (
                  <>
                    {building.doorsDetails.map((door: any, doorIdx: number) => {
                      if (!door.bbox) return null;
                      const doorIsPercentage = door.bbox.xmax <= 100 && door.bbox.ymax <= 100;
                      const doorBbox: BBox = {
                        id: `door-${index}-${doorIdx}`,
                        xmin: door.bbox.xmin || 0,
                        ymin: door.bbox.ymin || 0,
                        xmax: door.bbox.xmax || 0,
                        ymax: door.bbox.ymax || 0,
                      };
                      const doorRect = getKonvaRect(doorBbox, doorIsPercentage);
                      return (
                        <Rect
                          key={`door-${index}-${doorIdx}`}
                          x={doorRect.x}
                          y={doorRect.y}
                          width={doorRect.width}
                          height={doorRect.height}
                          fill="rgba(255, 0, 0, 0.15)"
                          stroke="rgba(255, 0, 0, 0.8)"
                          strokeWidth={1.5}
                          listening={false}
                        />
                      );
                    })}
                  </>
                )}
              </React.Fragment>
            );
          })}

          {/* Визуализация элементов фасада из facadeElements (если есть) */}
          {showFacadeElements && facadeElements && (
            <>
              {/* Окна */}
              {facadeElements.windows && facadeElements.windows.map((window: any, idx: number) => {
                if (!window.bbox) return null;
                const winIsPercentage = window.bbox.xmax <= 100 && window.bbox.ymax <= 100;
                const winBbox: BBox = {
                  id: `window-global-${idx}`,
                  xmin: window.bbox.xmin || 0,
                  ymin: window.bbox.ymin || 0,
                  xmax: window.bbox.xmax || 0,
                  ymax: window.bbox.ymax || 0,
                };
                const winRect = getKonvaRect(winBbox, winIsPercentage);
                return (
                  <Rect
                    key={`window-global-${idx}`}
                    x={winRect.x}
                    y={winRect.y}
                    width={winRect.width}
                    height={winRect.height}
                    fill="rgba(255, 255, 0, 0.15)"
                    stroke="rgba(255, 255, 0, 0.8)"
                    strokeWidth={1}
                    listening={false}
                  />
                );
              })}

              {/* Двери */}
              {facadeElements.doors && facadeElements.doors.map((door: any, idx: number) => {
                if (!door.bbox) return null;
                const doorIsPercentage = door.bbox.xmax <= 100 && door.bbox.ymax <= 100;
                const doorBbox: BBox = {
                  id: `door-global-${idx}`,
                  xmin: door.bbox.xmin || 0,
                  ymin: door.bbox.ymin || 0,
                  xmax: door.bbox.xmax || 0,
                  ymax: door.bbox.ymax || 0,
                };
                const doorRect = getKonvaRect(doorBbox, doorIsPercentage);
                return (
                  <Rect
                    key={`door-global-${idx}`}
                    x={doorRect.x}
                    y={doorRect.y}
                    width={doorRect.width}
                    height={doorRect.height}
                    fill="rgba(255, 0, 0, 0.15)"
                    stroke="rgba(255, 0, 0, 0.8)"
                    strokeWidth={1.5}
                    listening={false}
                  />
                );
              })}

              {/* Балконы */}
              {facadeElements.balconies && facadeElements.balconies.map((balcony: any, idx: number) => {
                if (!balcony.bbox) return null;
                const balIsPercentage = balcony.bbox.xmax <= 100 && balcony.bbox.ymax <= 100;
                const balBbox: BBox = {
                  id: `balcony-global-${idx}`,
                  xmin: balcony.bbox.xmin || 0,
                  ymin: balcony.bbox.ymin || 0,
                  xmax: balcony.bbox.xmax || 0,
                  ymax: balcony.bbox.ymax || 0,
                };
                const balRect = getKonvaRect(balBbox, balIsPercentage);
                return (
                  <Rect
                    key={`balcony-global-${idx}`}
                    x={balRect.x}
                    y={balRect.y}
                    width={balRect.width}
                    height={balRect.height}
                    fill="rgba(0, 255, 0, 0.15)"
                    stroke="rgba(0, 255, 0, 0.8)"
                    strokeWidth={1}
                    listening={false}
                  />
                );
              })}
            </>
          )}
          {editable && selectedId && (
            <Transformer
              ref={transformerRef}
              boundBoxFunc={(oldBox, newBox) => {
                // Ограничиваем размеры
                if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
                  return oldBox;
                }
                // Ограничиваем границы
                if (newBox.x < 0) {
                  newBox.width += newBox.x;
                  newBox.x = 0;
                }
                if (newBox.y < 0) {
                  newBox.height += newBox.y;
                  newBox.y = 0;
                }
                if (newBox.x + newBox.width > displayWidth) {
                  newBox.width = displayWidth - newBox.x;
                }
                if (newBox.y + newBox.height > displayHeight) {
                  newBox.height = displayHeight - newBox.y;
                }
                return newBox;
              }}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}

