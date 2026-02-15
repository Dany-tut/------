// Утилита для обрезки изображения по полигону

import type { BuildingSelection } from '@/components/BuildingSelector';

/**
 * Обрезает изображение по полигону выделения
 */
export async function cropImageByPolygon(
  imageUrl: string,
  selection: BuildingSelection,
  imageWidth: number,
  imageHeight: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error('Не удалось получить контекст canvas'));
            return;
          }

          // Находим границы полигона
          const points = selection.points;
          if (!points || points.length < 3) {
            reject(new Error('Недостаточно точек в полигоне'));
            return;
          }

          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          
          points.forEach(point => {
            if (point && typeof point.x === 'number' && typeof point.y === 'number') {
              minX = Math.min(minX, point.x);
              minY = Math.min(minY, point.y);
              maxX = Math.max(maxX, point.x);
              maxY = Math.max(maxY, point.y);
            }
          });

          // Проверяем валидность границ
          if (!isFinite(minX) || !isFinite(minY) || !isFinite(maxX) || !isFinite(maxY)) {
            reject(new Error('Некорректные координаты полигона'));
            return;
          }

          // Размеры обрезанного изображения
          const cropWidth = Math.max(1, maxX - minX);
          const cropHeight = Math.max(1, maxY - minY);
          
          canvas.width = cropWidth;
          canvas.height = cropHeight;

          // Создаем путь для обрезки
          ctx.beginPath();
          const firstPoint = points[0];
          ctx.moveTo(firstPoint.x - minX, firstPoint.y - minY);
          
          for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x - minX, points[i].y - minY);
          }
          ctx.closePath();
          ctx.clip();

          // Рисуем изображение с учетом смещения
          ctx.drawImage(img, -minX, -minY, imageWidth, imageHeight);

          // Конвертируем в data URL
          const croppedImageUrl = canvas.toDataURL('image/png');
          resolve(croppedImageUrl);
        } catch (error) {
          reject(error instanceof Error ? error : new Error('Ошибка обработки изображения'));
        }
      };

      img.onerror = (error) => {
        reject(new Error('Ошибка загрузки изображения'));
      };

      img.src = imageUrl;
    } catch (error) {
      reject(error instanceof Error ? error : new Error('Ошибка создания превью'));
    }
  });
}
