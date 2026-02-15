import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { BuildingImageUpload } from '@/components/BuildingImageUpload';
import { BuildingAnalysisResults } from '@/components/BuildingAnalysisResults';
import { BuildingSelector } from '@/components/BuildingSelector';
import { BuildingFeedbackModal } from '@/components/BuildingFeedbackModal';
import { analyzeBuildingImage, createAnalysisSummary, formatDetailLevel } from '@/utils/buildingAnalyzer';
import { calculateMetrics } from '@/utils/calculationEngine';
import { cropImageByPolygon } from '@/utils/imageCrop';
import type { ImageAnalysisResult } from '@/types/buildingAnalysis';
import type { BuildingSelection } from '@/components/BuildingSelector';
import type { AnalysisFeedback, AnalysisStatus } from '@/types/analysisFeedback';
import { Card } from '@/components/Card';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export function AIAssistant() {
  const [analysisResults, setAnalysisResults] = useState<ImageAnalysisResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<Array<{ file: File; url: string; selections: BuildingSelection[] }>>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [selectedResultForFeedback, setSelectedResultForFeedback] = useState<ImageAnalysisResult | null>(null);
  const [feedback, setFeedback] = useState<AnalysisFeedback | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);
  const [currentBuildingFeedback, setCurrentBuildingFeedback] = useState<{ imageId: string; buildingId: string; selectionId?: string } | null>(null);
  const [feedbacksMap, setFeedbacksMap] = useState<Map<string, AnalysisFeedback>>(new Map());
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Обработка вставки из буфера обмена (Ctrl+V)
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      try {
        // Проверяем, что пользователь не вводит текст в поле ввода
        const target = e.target as HTMLElement;
        if (target && (
          target.tagName === 'INPUT' || 
          target.tagName === 'TEXTAREA' || 
          target.isContentEditable
        )) {
          return; // Не обрабатываем, если пользователь вводит текст
        }

        const items = e.clipboardData?.items;
        if (!items || items.length === 0) return;

        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item && item.type && item.type.indexOf('image') !== -1) {
            e.preventDefault();
            e.stopPropagation();
            
            try {
              const file = item.getAsFile();
              if (file) {
                // Проверяем размер файла (50MB максимум)
                const maxSize = 50 * 1024 * 1024; // 50MB
                if (file.size > maxSize) {
                  alert(`Файл слишком большой. Максимальный размер: 50MB. Ваш файл: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
                  return;
                }

                // Если файл из буфера обмена не имеет имени, создаем его
                let finalFile = file;
                if (!file.name || file.name === 'image.png' || file.name === 'blob') {
                  let extension = 'png';
                  if (item.type.includes('jpeg') || item.type.includes('jpg')) {
                    extension = 'jpg';
                  } else if (item.type.includes('png')) {
                    extension = 'png';
                  } else if (item.type.includes('gif')) {
                    extension = 'gif';
                  } else if (item.type.includes('webp')) {
                    extension = 'webp';
                  }
                  const fileName = `pasted-image-${Date.now()}.${extension}`;
                  finalFile = new File([file], fileName, { type: file.type });
                }

                const url = URL.createObjectURL(finalFile);
                setUploadedImages((prev) => {
                  const newImages = [...prev, { file: finalFile, url, selections: [] }];
                  setSelectedImageIndex(prev.length);
                  return newImages;
                });
                
                // Обрабатываем только первое изображение
                break;
              }
            } catch (fileError) {
              console.error('Ошибка обработки файла из буфера обмена:', fileError);
              // Не показываем ошибку пользователю, просто пропускаем
            }
          }
        }
      } catch (error) {
        console.error('Ошибка обработки вставки из буфера обмена:', error);
        // Не показываем ошибку пользователю, чтобы не было белого экрана
      }
    };

    window.addEventListener('paste', handlePaste, true); // Используем capture phase
    return () => window.removeEventListener('paste', handlePaste, true);
  }, []);

  // Загружаем обратную связь для всех результатов при их изменении
  useEffect(() => {
    const loadAllFeedbacks = async () => {
      for (const result of analysisResults) {
        try {
          const response = await fetch(`/api/analysis-feedback/${result.imageId}`);
          if (response.ok) {
            const feedback = await response.json();
            setFeedbacksMap(prev => {
              const newMap = new Map(prev);
              newMap.set(result.imageId, feedback);
              return newMap;
            });
          }
        } catch (error) {
          console.error(`Ошибка загрузки обратной связи для ${result.imageId}:`, error);
        }
      }
    };

    if (analysisResults.length > 0) {
      loadAllFeedbacks();
    }
  }, [analysisResults]);

  const handleFileSelect = async (files: File[]) => {
    try {
      if (!files || files.length === 0) {
        console.warn('Нет файлов для обработки');
        return;
      }

      console.log('Обработка выбранных файлов:', files.length);
      const newImages: Array<{ file: File; url: string; selections: BuildingSelection[] }> = [];
      
      for (const file of files) {
        if (!file) {
          console.warn('Пропущен пустой файл');
          continue;
        }

        try {
          // Проверяем тип файла
          const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
          if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
            console.warn(`Неподдерживаемый тип файла: ${file.type || file.name}`);
            continue;
          }

          // Проверяем размер файла (50MB максимум)
          const maxSize = 50 * 1024 * 1024; // 50MB
          if (file.size > maxSize) {
            alert(`Файл "${file.name}" слишком большой. Максимальный размер: 50MB. Ваш файл: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
            continue;
          }

          // Проверяем, что файл не пустой
          if (file.size === 0) {
            console.warn(`Файл "${file.name}" пустой`);
            continue;
          }

          const url = URL.createObjectURL(file);
          newImages.push({ file, url, selections: [] });
          console.log('Добавлен файл:', file.name, 'размер:', file.size);
        } catch (fileError) {
          console.error('Ошибка обработки файла:', fileError, file);
          // Продолжаем обработку других файлов
        }
      }

      if (newImages.length > 0) {
        // Используем функциональное обновление состояния для безопасности
        setUploadedImages((prev) => {
          try {
            const updated = [...prev, ...newImages];
            console.log('Обновлен список изображений, всего:', updated.length);
            return updated;
          } catch (stateError) {
            console.error('Ошибка обновления состояния:', stateError);
            return prev; // Возвращаем предыдущее состояние при ошибке
          }
        });
        setSelectedImageIndex((prev) => {
          try {
            return prev === null ? 0 : prev;
          } catch (stateError) {
            console.error('Ошибка обновления selectedImageIndex:', stateError);
            return prev;
          }
        });
      } else {
        console.warn('Не удалось обработать ни одного файла');
      }
    } catch (error) {
      console.error('Критическая ошибка при выборе файлов:', error);
      // Показываем пользователю понятное сообщение
      alert('Произошла ошибка при загрузке файлов. Проверьте консоль для деталей.');
    }
  };

  const handleSelectionsChange = useCallback((index: number, selections: BuildingSelection[]) => {
    setUploadedImages((prev) => {
      // Проверяем, что индекс валидный
      if (index < 0 || index >= prev.length) {
        console.warn(`Некорректный индекс для обновления выделений: ${index}`);
        return prev;
      }
      
      const imageData = prev[index];
      if (!imageData) {
        console.warn(`Изображение с индексом ${index} не найдено`);
        return prev;
      }
      
      const updated = [...prev];
      updated[index] = { ...imageData, selections };
      return updated;
    });
  }, []);

  const handleAnalyze = async () => {
    if (uploadedImages.length === 0) return;

    setIsAnalyzing(true);
    const newResults: ImageAnalysisResult[] = [];

    try {
      for (let i = 0; i < uploadedImages.length; i++) {
        const { file, selections } = uploadedImages[i];
        const imageId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        try {
          // Проверяем, что file существует
          if (!file) {
            console.error(`Файл не найден для изображения ${i}`);
            continue;
          }
          
          // Анализируем изображение с учетом выделений и комментариев
          const result = await analyzeBuildingImage(file, imageId, selections);
          
          // Проверяем, что результат валидный
          if (!result) {
            console.error(`Результат анализа пустой для файла ${file.name || 'unknown'}`);
            continue;
          }
          
          if (!result.imageName) {
            console.warn(`Результат анализа не содержит imageName, используем имя файла`);
            result.imageName = file.name || `image-${i + 1}`;
          }
          
          // Сохраняем информацию о выделениях и создаем превью
          if (selections && selections.length > 0) {
            result.selectedBuildingsCount = selections.length;
            result.sources.push(`Выделено зданий: ${selections.length}`);
            
            // Создаем превью для каждого выделения (асинхронно, не блокируем анализ)
            try {
              const selectionPreviews = await Promise.all(
                selections.map(async (selection) => {
                  try {
                    // Получаем размеры изображения
                    const img = new Image();
                    const imageUrlToUse = result.imageUrl || URL.createObjectURL(file);
                    
                    await new Promise((resolve, reject) => {
                      img.onload = () => resolve(undefined);
                      img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
                      img.src = imageUrlToUse;
                    });
                    
                    const previewUrl = await cropImageByPolygon(
                      imageUrlToUse,
                      selection,
                      img.naturalWidth,
                      img.naturalHeight
                    );
                    
                    return {
                      selectionId: selection.id,
                      previewUrl,
                      comment: selection.comment || '',
                    };
                  } catch (error) {
                    console.error('Ошибка создания превью для выделения:', error);
                    return {
                      selectionId: selection.id,
                      previewUrl: undefined,
                    };
                  }
                })
              );
              
              result.selections = selectionPreviews;
            } catch (previewError) {
              console.error('Ошибка создания превью:', previewError);
              // Продолжаем без превью
              result.selections = selections.map(s => ({
                selectionId: s.id,
                previewUrl: undefined,
                comment: s.comment || '',
              }));
            }
          }
          
          if (result && result.imageName) {
            newResults.push(result);
          } else {
            console.error(`Результат анализа невалидный для файла ${file?.name || `image-${i}` || 'unknown'}`);
          }
        } catch (imageError) {
          const fileName = file?.name || `image-${i}` || 'unknown';
          console.error(`Ошибка анализа изображения ${fileName}:`, imageError);
          console.error('Детали ошибки:', {
            message: imageError instanceof Error ? imageError.message : String(imageError),
            stack: imageError instanceof Error ? imageError.stack : undefined,
            file: file ? { name: file.name, size: file.size, type: file.type } : 'file is null',
          });
          // Продолжаем обработку остальных изображений
        }
      }

      if (newResults.length > 0) {
        console.log('Анализ завершен, получено результатов:', newResults.length);
        console.log('Детали результатов:', newResults.map(r => ({
          imageId: r.imageId,
          imageName: r.imageName,
          buildingsCount: r.buildings.length,
          selectionsCount: r.selections?.length || 0,
        })));
        
        setAnalysisResults((prev) => {
          const updated = [...prev, ...newResults];
          console.log('Обновлены результаты анализа, всего:', updated.length);
          return updated;
        });
        
        // Прокручиваем к результатам после анализа
        setTimeout(() => {
          const resultsElement = document.getElementById('analysis-results');
          if (resultsElement) {
            console.log('Прокручиваем к результатам анализа');
            resultsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            console.warn('Элемент analysis-results не найден для прокрутки, попробуем через 500мс');
            setTimeout(() => {
              const retryElement = document.getElementById('analysis-results');
              if (retryElement) {
                retryElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                console.error('Элемент analysis-results все еще не найден после повторной попытки');
              }
            }, 500);
          }
        }, 300);
        
        // Сохраняем результаты в базу данных как обучающие данные
        try {
          for (let i = 0; i < uploadedImages.length; i++) {
            const imageData = uploadedImages[i];
            if (!imageData || !imageData.file) {
              console.warn(`Пропущено изображение ${i}: нет данных`);
              continue;
            }
            
            const { file, selections } = imageData;
            const result = newResults[i];
            
            if (!result) {
              console.warn(`Пропущен результат для изображения ${i}: результат не найден`);
              continue;
            }
            
            if (!result.imageName) {
              console.warn(`Результат для изображения ${i} не содержит imageName, используем имя файла`);
              result.imageName = file.name || `image-${i + 1}`;
            }
            
            if (!result.buildings || !Array.isArray(result.buildings)) {
              console.warn(`Результат для изображения ${i} не содержит buildings, используем пустой массив`);
              result.buildings = [];
            }
            
            // Формируем аннотацию на основе результатов анализа и выделений
            const annotation = {
              buildings: result.buildings.map((building, idx) => {
                if (!building || !building.id) {
                  console.warn(`Здание ${idx} невалидное, пропускаем`);
                  return null;
                }
                return {
                  buildingId: building.id,
                  selection: selections?.[idx] ? {
                    id: selections[idx].id,
                    points: selections[idx].points,
                    comment: selections[idx].comment || '',
                    category: selections[idx].category || 'building',
                  } : null,
                  analysis: {
                    color: building.color,
                    height: building.height,
                    materials: building.materials,
                    facadeDetailLevel: building.facadeDetailLevel,
                    courtyardDetailLevel: building.courtyardDetailLevel,
                    area: building.area,
                    category: building.category,
                  },
                  notes: selections?.[idx]?.comment || '',
                };
              }).filter(b => b !== null), // Убираем null значения
              environment: result.environment || {},
              totalArea: result.totalArea || 0,
              analysisDate: result.analysisDate || new Date().toISOString(),
              processingTime: result.processingTime || 0,
            };
            
            // Загружаем файл и сохраняем как обучающие данные
            const formData = new FormData();
            formData.append('file', file);
            formData.append('annotation', JSON.stringify(annotation));
            formData.append('description', `Анализ изображения: ${result.imageName || file.name || 'unknown'}. Выделено зданий: ${selections?.length || 0}`);
            formData.append('tags', JSON.stringify(['ai-analysis', 'auto-generated']));
            
            const saveResponse = await fetch('/api/training-data', {
              method: 'POST',
              body: formData,
            });
            
            if (saveResponse.ok) {
              console.log('Результаты анализа сохранены в обучающие данные:', result.imageName);
            } else {
              const errorData = await saveResponse.json().catch(() => ({ error: 'Неизвестная ошибка' }));
              console.error('Ошибка сохранения результатов в обучающие данные:', errorData);
            }
          }
        } catch (saveError) {
          console.error('Ошибка сохранения результатов анализа:', saveError);
          // Не блокируем отображение результатов из-за ошибки сохранения
        }
        
        // Очищаем загруженные изображения только после успешного анализа
        // Задержка, чтобы пользователь увидел, что анализ завершен
        setTimeout(() => {
          // Освобождаем blob URLs перед очисткой
          uploadedImages.forEach((imageData) => {
            if (imageData && imageData.url && imageData.url.startsWith('blob:')) {
              URL.revokeObjectURL(imageData.url);
            }
          });
          setUploadedImages([]);
          setSelectedImageIndex(null);
        }, 500);
      } else {
        alert('Не удалось проанализировать ни одного изображения. Проверьте консоль для деталей.');
        // Не очищаем uploadedImages, чтобы пользователь мог попробовать снова
      }
    } catch (error) {
      console.error('Ошибка анализа изображений:', error);
      console.error('Детали ошибки:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      alert(`Произошла ошибка при анализе изображений: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}\n\nПроверьте консоль браузера для деталей.`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClearResults = () => {
    setAnalysisResults([]);
    setSelectedResultForFeedback(null);
    setFeedback(null);
  };

  const handleOpenFeedback = (result: ImageAnalysisResult) => {
    setSelectedResultForFeedback(result);
    setCurrentBuildingFeedback(null); // Общая обратная связь, не по конкретному зданию
    loadFeedback(result.imageId);
    setShowFeedbackModal(true);
  };

  const loadFeedback = async (analysisId: string) => {
    try {
      const response = await fetch(`/api/analysis-feedback/${analysisId}`);
      if (response.ok) {
        const data = await response.json();
        setFeedback(data);
        // Обновляем карту обратной связи
        setFeedbacksMap(prev => {
          const newMap = new Map(prev);
          newMap.set(analysisId, data);
          return newMap;
        });
      } else if (response.status === 404) {
        // Создаем новую обратную связь если не найдена
        setFeedback({
          id: `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          analysisId,
          status: 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else {
        throw new Error('Ошибка загрузки обратной связи');
      }
    } catch (error) {
      console.error('Ошибка загрузки обратной связи:', error);
      // Создаем новую обратную связь при ошибке
      setFeedback({
        id: `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        analysisId,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveFeedback = async () => {
    if (!feedback || !selectedResultForFeedback) return;

    setIsSavingFeedback(true);
    try {
      // Всегда используем POST - сервер сам определит, создавать или обновлять
      const response = await fetch('/api/analysis-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback),
      });

      if (response.ok) {
        const saved = await response.json();
        setFeedback(saved);
        // Обновляем карту обратной связи
        setFeedbacksMap(prev => {
          const newMap = new Map(prev);
          newMap.set(saved.analysisId, saved);
          return newMap;
        });
        
        // Обновляем обучающие данные с обратной связью
        try {
          // Находим соответствующий результат анализа
          const result = analysisResults.find(r => r.imageId === saved.analysisId);
          if (result && selectedResultForFeedback) {
            // Обновляем аннотацию с учетом обратной связи
            const annotation = {
              buildings: result.buildings.map((building, idx) => {
                const buildingFeedback = saved.corrections?.buildings?.find(b => b.buildingId === building.id);
                const selectionPreview = result.selections?.[idx];
                
                return {
                  buildingId: building.id,
                  selection: selectionPreview ? {
                    id: selectionPreview.selectionId,
                    points: [], // Точки уже сохранены
                    comment: selectionPreview.comment || '',
                  } : null,
                  analysis: {
                    color: buildingFeedback?.corrections?.color || building.color,
                    height: buildingFeedback?.corrections?.height || building.height,
                    materials: buildingFeedback?.corrections?.materials || building.materials,
                    facadeDetailLevel: buildingFeedback?.corrections?.facadeDetailLevel || building.facadeDetailLevel,
                    courtyardDetailLevel: buildingFeedback?.corrections?.courtyardDetailLevel || building.courtyardDetailLevel,
                    area: buildingFeedback?.corrections?.area !== undefined ? buildingFeedback.corrections.area : building.area,
                  },
                  notes: buildingFeedback?.notes || selectionPreview?.comment || '',
                  feedback: buildingFeedback, // Сохраняем обратную связь
                };
              }),
              environment: saved.corrections?.environment || result.environment,
              totalArea: saved.corrections?.totalArea || result.totalArea,
              analysisDate: result.analysisDate,
              processingTime: result.processingTime,
              feedback: saved, // Сохраняем всю обратную связь
            };
            
            // Обновляем training-data через API
            try {
              const updateResponse = await fetch('/api/training-data', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  analysisId: saved.analysisId,
                  annotation: annotation,
                  feedback: saved,
                }),
              });
              
              if (updateResponse.ok) {
                console.log('Обучающие данные обновлены с обратной связью');
              } else {
                console.warn('Не удалось обновить обучающие данные, но обратная связь сохранена');
              }
            } catch (updateError) {
              console.warn('Ошибка обновления обучающих данных:', updateError);
              // Не блокируем сохранение обратной связи
            }
          }
        } catch (updateError) {
          console.error('Ошибка обновления обучающих данных:', updateError);
          // Не блокируем сохранение обратной связи из-за ошибки обновления
        }
        
        setShowSuccessModal(true);
        setShowFeedbackModal(false);
        // Автоматически закрываем модальное окно через 2 секунды
        setTimeout(() => {
          setShowSuccessModal(false);
        }, 2000);
      } else {
        // Пытаемся прочитать ответ как JSON или текст
        let errorMessage = 'Неизвестная ошибка';
        try {
          const errorText = await response.text();
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error || errorData.details || errorText;
          } catch {
            errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
          }
        } catch (readError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        console.error('Ошибка сохранения обратной связи:', {
          status: response.status,
          statusText: response.statusText,
          error: errorMessage,
        });
        alert(`Ошибка сохранения: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка сохранения обратной связи (исключение):', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка сохранения обратной связи: ${errorMessage}\n\nПроверьте консоль браузера для деталей.`);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handleStatusChange = (status: AnalysisStatus) => {
    if (!feedback) return;
    setFeedback({
      ...feedback,
      status,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  // Безопасное создание сводки
  let summary;
  try {
    summary = createAnalysisSummary(analysisResults);
  } catch (error) {
    console.error('Ошибка создания сводки:', error);
    // Создаем пустую сводку при ошибке
    summary = {
      totalBuildings: 0,
      courtyardDetailLevel: 'low',
      environmentDetailLevel: 'low',
      facadeDetailLevel: 'low',
      totalArea: 0,
      averageFloors: 0,
      dominantColors: [],
      commonMaterials: [],
      sources: [],
    };
  }
  
  // Безопасный расчет метрик с обработкой ошибок
  let metrics = null;
  try {
    if (analysisResults.length > 0 && summary.totalBuildings > 0) {
      metrics = calculateMetrics(summary, analysisResults);
    }
  } catch (error) {
    console.error('Ошибка расчета метрик:', error);
    // Продолжаем работу без метрик
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        {/* Заголовок */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  AI Ассистент для анализа зданий
                </h1>
                <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 rounded-lg text-sm font-medium">
                  ТЕСТОВАЯ ВЕРСИЯ
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Загрузите изображения зданий для автоматического анализа. После анализа вы можете дать обратную связь для улучшения AI.
              </p>
            </div>
            <a
              href="/admin/training-data"
              className="px-4 py-2 bg-gray-900 dark:bg-gray-400 text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-500 transition-colors text-sm whitespace-nowrap"
            >
              Обучение AI →
            </a>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Внимание:</strong> Это тестовая версия AI ассистента. Для обучения модели загружайте файлы с аннотациями на{' '}
              <a href="/admin/training-data" className="underline font-medium">
                странице обучения
              </a>
              . После анализа вы можете дать обратную связь прямо здесь — это поможет улучшить работу AI.
            </p>
          </div>
        </div>

        {/* Загрузка изображений */}
        <Card className="p-6 mb-6">
          <BuildingImageUpload
            onFilesSelected={handleFileSelect}
            isAnalyzing={isAnalyzing}
          />
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-4 text-center">
            Или нажмите <kbd className="px-2 py-1 bg-gray-200 dark:bg-[#1A1A1A] rounded">Ctrl+V</kbd> для вставки изображения из буфера обмена
          </p>
        </Card>

        {/* Выделение зданий на загруженных изображениях */}
        {uploadedImages.length > 0 && (
          <div className="space-y-4 mb-6">
            {uploadedImages.map((imageData, index) => {
              // Проверяем, что imageData и file существуют
              if (!imageData || !imageData.file) {
                console.warn(`Изображение ${index} невалидное, пропускаем`);
                return null;
              }
              
              const fileName = imageData.file.name || `Изображение ${index + 1}`;
              
              return (
                <Card key={index} className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {fileName}
                    </h3>
                    <button
                      onClick={() => {
                        setUploadedImages((prev) => {
                          const filtered = prev.filter((_, i) => i !== index);
                          // Также очищаем URL для удаленного изображения
                          if (imageData.url && imageData.url.startsWith('blob:')) {
                            URL.revokeObjectURL(imageData.url);
                          }
                          return filtered;
                        });
                        if (selectedImageIndex === index) {
                          setSelectedImageIndex(null);
                        } else if (selectedImageIndex !== null && selectedImageIndex > index) {
                          setSelectedImageIndex(selectedImageIndex - 1);
                        }
                      }}
                      className="text-red-600 dark:text-red-400 hover:text-red-700 text-sm"
                    >
                      Удалить
                    </button>
                  </div>
                  <ErrorBoundary
                    fallback={
                      <div className="text-red-600 dark:text-red-400 p-4">
                        Ошибка при загрузке селектора изображения. Попробуйте удалить и загрузить заново.
                      </div>
                    }
                  >
                    <BuildingSelector
                      imageUrl={imageData.url}
                      imageName={fileName}
                      onSelectionsChange={(selections) => handleSelectionsChange(index, selections)}
                      initialSelections={imageData.selections || []}
                    />
                  </ErrorBoundary>
                </Card>
              );
            })}
            <div className="flex justify-end">
              <button
                onClick={() => {
                  console.log('Нажата кнопка "Начать анализ"', {
                    uploadedImagesCount: uploadedImages.length,
                    isAnalyzing,
                  });
                  handleAnalyze();
                }}
                disabled={isAnalyzing || uploadedImages.length === 0}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? 'Анализ...' : `Начать анализ (${uploadedImages.length})`}
              </button>
            </div>
          </div>
        )}

        {/* Результаты анализа */}
        {analysisResults.length > 0 && (
          <motion.div
            id="analysis-results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Результаты анализа
              </h2>
              <button
                onClick={handleClearResults}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
              >
                Очистить результаты
              </button>
            </div>
            <BuildingAnalysisResults 
              results={analysisResults} 
              summary={summary}
              feedbacks={feedbacksMap}
              onBuildingFeedback={(resultId, buildingId, selectionId) => {
                const result = analysisResults.find(r => r.imageId === resultId);
                if (result) {
                  const building = result.buildings.find(b => b.id === buildingId);
                  if (building) {
                    // Находим превью выделения
                    const selectionPreview = result.selections?.find(s => s.selectionId === selectionId);
                    
                    // Открываем модальное окно обратной связи для конкретного здания
                    setSelectedResultForFeedback(result);
                    setCurrentBuildingFeedback({ imageId: resultId, buildingId, selectionId });
                    setFeedback({
                      id: `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      analysisId: resultId,
                      status: 'pending',
                      corrections: {
                        buildings: [{
                          buildingId: buildingId,
                          corrections: {
                            color: building.color,
                            height: building.height,
                            materials: building.materials,
                            facadeDetailLevel: building.facadeDetailLevel,
                            courtyardDetailLevel: building.courtyardDetailLevel,
                            area: building.area,
                          },
                          notes: selectionPreview?.comment || '',
                        }],
                      },
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    });
                    setShowFeedbackModal(true);
                  }
                }
              }}
            />

            {/* Расчетные метрики */}
            {metrics && (
              <Card className="p-4 mt-6">
                <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                  Расчетные показатели
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Фасады</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.facades}ч</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Перенос зданий UE</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.buildingTransferUE}ч</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Благоустройство</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.landscaping}ч</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">МАФ</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.maf}ч</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Озеленение</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.greening}ч</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Интерьеры</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{metrics.interiors}ч</p>
                  </div>
                  <div className="col-span-2 md:col-span-4 lg:col-span-7 pt-3 border-t border-gray-200 dark:border-[#1A1A1A]">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">ИТОГО</p>
                        <p className="text-lg font-bold text-gray-900 dark:text-white">{metrics.total}ч</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Сотрудников: {metrics.employees}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Дней: {metrics.days}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Кнопка для обратной связи */}
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => {
                  // Открываем обратную связь для первого результата или показываем список
                  if (analysisResults.length === 1) {
                    handleOpenFeedback(analysisResults[0]);
                  } else {
                    // Если несколько результатов, можно показать выбор или открыть для всех
                    handleOpenFeedback(analysisResults[0]);
                  }
                }}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Дать обратную связь по анализу
              </button>
            </div>

            {/* Список результатов с кнопками обратной связи */}
            <div className="mt-6 space-y-4">
              {analysisResults.map((result) => {
                const resultSummary = createAnalysisSummary([result]);
                let resultMetrics = null;
                try {
                  if (resultSummary.totalBuildings > 0) {
                    resultMetrics = calculateMetrics(resultSummary, [result]);
                  }
                } catch (error) {
                  console.error('Ошибка расчета метрик для результата:', error);
                }
                
                return (
                  <Card key={result.imageId} className="p-4">
                    <div className="flex items-start gap-4">
                      {result.imageUrl && (
                        <img
                          src={result.imageUrl}
                          alt={result.imageName}
                          className="w-24 h-24 object-cover rounded-lg border border-gray-200 dark:border-[#1A1A1A] flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                            {result.imageName}
                          </h3>
                          <button
                            onClick={() => handleOpenFeedback(result)}
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                          >
                            Обратная связь
                          </button>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs mb-2">
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Зданий: </span>
                            <span className="font-semibold text-gray-900 dark:text-white">{resultSummary.totalBuildings}</span>
                          </div>
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Фасады: </span>
                            <span className="font-semibold text-gray-900 dark:text-white">{formatDetailLevel(resultSummary.facadeDetailLevel)}</span>
                          </div>
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Двор: </span>
                            <span className="font-semibold text-gray-900 dark:text-white">{formatDetailLevel(resultSummary.courtyardDetailLevel)}</span>
                          </div>
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Окружение: </span>
                            <span className="font-semibold text-gray-900 dark:text-white">{formatDetailLevel(resultSummary.environmentDetailLevel)}</span>
                          </div>
                        </div>
                        {resultMetrics && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            Расчет: {resultMetrics.total}ч ({resultMetrics.employees} сотрудников, {resultMetrics.days} дней)
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Модальное окно обратной связи */}
        {showFeedbackModal && selectedResultForFeedback && feedback && (
          <BuildingFeedbackModal
            result={selectedResultForFeedback}
            feedback={feedback}
            onFeedbackChange={setFeedback}
            onStatusChange={handleStatusChange}
            onSave={handleSaveFeedback}
            onClose={() => {
              setShowFeedbackModal(false);
              setCurrentBuildingFeedback(null);
            }}
            isSaving={isSavingFeedback}
            buildingId={currentBuildingFeedback?.buildingId}
            selectionId={currentBuildingFeedback?.selectionId}
          />
        )}

        {/* Информация о системе */}
        {analysisResults.length === 0 && (
          <Card className="p-6 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Как это работает?
            </h3>
            <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
              <li>• Загрузите изображения зданий в форматах PNG или JPEG (или вставьте через Ctrl+V)</li>
              <li>• На генпланах выделите прямоугольником здания, которые нужно проанализировать</li>
              <li>• Остальные здания на плане будут проигнорированы AI</li>
              <li>• AI анализирует каждое изображение и определяет характеристики зданий</li>
              <li>• Вы получите детальный анализ с указанием источников данных</li>
              <li>• Система автоматически создает краткую сводку по всем загруженным изображениям</li>
            </ul>
          </Card>
        )}
      </div>

      {/* Красивое модальное окно подтверждения сохранения */}
      {showSuccessModal && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm"
            onClick={() => setShowSuccessModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", duration: 0.3 }}
              className="modal-panel bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-2xl p-8 max-w-md w-full mx-4 border border-gray-200 dark:border-[#2A2A2A]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center">
                {/* Иконка успеха */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                  className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4"
                >
                  <svg
                    className="w-10 h-10 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </motion.div>
                
                {/* Заголовок */}
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Успешно!
                </h3>
                
                {/* Сообщение */}
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Обратная связь сохранена и добавлена в обучающие данные
                </p>
                
                {/* Кнопка OK */}
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors w-full"
                >
                  OK
                </button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
