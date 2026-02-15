import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { ProjectRequest, QuoteCalculatorParams } from '@/types';
import type { TrainingData } from '@/types/trainingData';
import type { ImageAnalysisResult } from '@/types/buildingAnalysis';

interface AIAnalysisBlockProps {
  project: ProjectRequest;
  onApplyRecommendations: (params: QuoteCalculatorParams) => void;
}

interface AIRecommendations {
  buildingCount: number;
  courtyardComplexity: string;
  environmentComplexity: string;
  facadeComplexity: string;
  territoryArea: { min: number; max: number };
  projectDuration: number;
  confidence: number;
  reasoning: string[];
}

export function AIAnalysisBlock({ project, onApplyRecommendations }: AIAnalysisBlockProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [recommendations, setRecommendations] = useState<AIRecommendations | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trainingDataList, setTrainingDataList] = useState<TrainingData[]>([]);
  const [selectedTrainingDataId, setSelectedTrainingDataId] = useState<string>('');
  const [selectedAnalysis, setSelectedAnalysis] = useState<ImageAnalysisResult | null>(null);
  const [isLoadingTrainingData, setIsLoadingTrainingData] = useState(false);

  useEffect(() => {
    loadTrainingDataList();
  }, []);

  useEffect(() => {
    if (project) {
      if (selectedTrainingDataId) {
        analyzeWithTrainingData(selectedTrainingDataId);
      } else {
        analyzeProject();
      }
    }
  }, [project, selectedTrainingDataId]);

  const loadTrainingDataList = async () => {
    setIsLoadingTrainingData(true);
    try {
      const response = await fetch('/api/training-data');
      if (response.ok) {
        const data = await response.json();
        setTrainingDataList(data || []);
      }
    } catch (err) {
      console.error('Ошибка загрузки обучающих данных:', err);
    } finally {
      setIsLoadingTrainingData(false);
    }
  };

  const analyzeWithTrainingData = async (trainingDataId: string) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      // Пробуем получить данные по ID, если не получается - ищем в уже загруженном списке
      let rawData: any = null;
      
      try {
        const response = await fetch(`/api/training-data/${trainingDataId}`);
        if (response.ok) {
          rawData = await response.json();
        }
      } catch (fetchError) {
        console.warn('Endpoint /api/training-data/:id не доступен, используем локальный список');
      }

      // Если не получили через endpoint, ищем в загруженном списке
      if (!rawData && trainingDataList.length > 0) {
        rawData = trainingDataList.find(td => td.id === trainingDataId);
      }

      if (!rawData) {
        throw new Error('Данные не найдены. Убедитесь, что выбранный анализ существует.');
      }
      
      // Парсим annotation, если это строка
      let trainingData: TrainingData = rawData;
      if (typeof rawData.annotation === 'string') {
        try {
          trainingData = {
            ...rawData,
            annotation: JSON.parse(rawData.annotation),
          };
        } catch (e) {
          console.error('Ошибка парсинга annotation:', e);
          throw new Error('Неверный формат данных аннотации');
        }
      }
      
      // Конвертируем TrainingData в ImageAnalysisResult
      const analysisResult = convertTrainingDataToAnalysisResult(trainingData);
      if (analysisResult) {
        setSelectedAnalysis(analysisResult);
        const recs = generateRecommendationsFromAnalysis(analysisResult, trainingData);
        setRecommendations(recs);
      } else {
        throw new Error('Не удалось преобразовать данные анализа: отсутствуют здания или неверный тип файла');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Неизвестная ошибка';
      setError(errorMessage);
      console.error('AI анализ ошибка:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeProject = async () => {
    setIsAnalyzing(true);
    setError(null);

    try {
      // Анализируем данные проекта
      const analysisData = {
        projectTitle: project.projectTitle || '',
        mainRequestText: project.mainRequestText || '',
        selectedFunctions: project.selectedFunctions || [],
        attachments: {
          filesCount: project.attachments?.files?.length || 0,
          linksCount: project.attachments?.links?.length || 0,
        },
      };

      // Имитация AI анализа (можно заменить на реальный API вызов)
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Генерируем рекомендации на основе данных проекта
      const recs = generateRecommendations(analysisData);
      setRecommendations(recs);
    } catch (err) {
      setError('Ошибка анализа проекта');
      console.error('AI анализ ошибка:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const convertTrainingDataToAnalysisResult = (data: TrainingData): ImageAnalysisResult | null => {
    if (data.fileType !== 'image') {
      return null;
    }

    const annotation = data.annotation;
    if (!annotation || !annotation.buildings || !Array.isArray(annotation.buildings)) {
      return null;
    }

    // Конвертируем здания в правильный формат
    const buildings = annotation.buildings.map((b: any, idx: number) => {
      // Поддерживаем разные форматы данных
      const buildingId = b.buildingId || b.id || `building-${idx + 1}`;
      const analysis = b.analysis || {};
      const selection = b.selection || {};
      const category = selection.category || b.category || 'building';
      const isTerritoryOrGreenery = category === 'territory' || category === 'greenery';
      
      return {
        id: buildingId,
        category: category,
        color: {
          primary: analysis.color?.primary || b.color?.primary || '#E8E8E8',
          secondary: analysis.color?.secondary || b.color?.secondary,
          description: analysis.color?.description || b.color?.description || 'Не определен',
          confidence: analysis.color?.confidence || 0.9,
        },
        height: isTerritoryOrGreenery ? undefined : {
          floors: analysis.height?.floors || b.height?.floors || 5,
          minFloors: analysis.height?.minFloors || b.height?.minFloors,
          maxFloors: analysis.height?.maxFloors || b.height?.maxFloors,
          estimatedHeight: analysis.height?.estimatedHeight || b.height?.estimatedHeight || ((analysis.height?.floors || b.height?.floors || 5) * 3.5),
          category: analysis.height?.category || b.height?.category || 'medium',
          confidence: analysis.height?.confidence || 0.9,
        },
        materials: (analysis.materials || b.materials || []).map((m: any) => ({
          name: m.name || m.type || 'Не определен',
          type: m.type || 'facade',
          description: m.description || m.name || '',
          confidence: m.confidence || 0.9,
        })),
        facadeDetailLevel: isTerritoryOrGreenery ? undefined : (analysis.facadeDetailLevel || b.facadeDetailLevel || 'medium'),
        courtyardDetailLevel: analysis.courtyardDetailLevel || b.courtyardDetailLevel,
        area: analysis.area || b.area || 0,
        source: data.fileName,
      };
    });

    const environment = annotation.environment || {
      detailLevel: 'medium',
      elements: [],
      source: data.fileName,
    };

    return {
      imageId: data.id,
      imageName: data.fileName,
      imageUrl: data.fileUrl,
      buildings,
      environment,
      totalArea: annotation.totalArea || 0,
      analysisDate: data.updatedAt || data.createdAt,
      processingTime: 0,
      sources: [data.fileName],
      selectedBuildingsCount: buildings.length,
      selections: buildings.map((b) => ({
        selectionId: b.id,
        previewUrl: undefined,
        comment: '',
      })),
    };
  };

  const generateRecommendationsFromAnalysis = (
    analysis: ImageAnalysisResult,
    trainingData: TrainingData
  ): AIRecommendations => {
    const reasoning: string[] = [];
    
    // Количество зданий из анализа
    const buildingCount = analysis.buildings?.length || 1;
    reasoning.push(`На основе анализа: обнаружено ${buildingCount} зданий`);

    // Анализ сложности на основе характеристик зданий
    const hasComplexMaterials = analysis.buildings?.some(b => 
      b.materials?.some((m: string) => ['стекло', 'металл', 'композит'].includes(m.toLowerCase()))
    );
    const hasHighFloors = analysis.buildings?.some(b => (b.height?.floors || 0) > 5);
    const avgFloors = analysis.buildings?.reduce((sum, b) => sum + (b.height?.floors || 0), 0) / (analysis.buildings?.length || 1) || 0;

    let courtyardComplexity = 'Просто';
    let environmentComplexity = 'Просто';
    let facadeComplexity = 'Просто';

    if (hasComplexMaterials || hasHighFloors || avgFloors > 10) {
      courtyardComplexity = 'Очень сложно';
      environmentComplexity = 'Сложно';
      facadeComplexity = 'Очень сложно';
      reasoning.push(`Высокая сложность: многоэтажные здания (${avgFloors.toFixed(1)} этажей в среднем)`);
    } else if (avgFloors > 5 || buildingCount > 3) {
      courtyardComplexity = 'Сложно';
      environmentComplexity = 'Сложно';
      facadeComplexity = 'Сложно';
      reasoning.push(`Средняя-высокая сложность проекта`);
    } else if (avgFloors > 3 || buildingCount > 1) {
      courtyardComplexity = 'Средне';
      environmentComplexity = 'Средне';
      facadeComplexity = 'Средне';
      reasoning.push(`Средняя сложность проекта`);
    } else {
      reasoning.push(`Базовая сложность проекта`);
    }

    // Площадь территории на основе анализа
    const totalArea = analysis.totalArea || 0;
    const territoryArea = {
      min: buildingCount,
      max: Math.min(30, Math.max(buildingCount * 2, Math.floor(totalArea / 1000))),
    };
    if (totalArea > 0) {
      reasoning.push(`Площадь территории: ${(totalArea / 1000).toFixed(1)} тыс. м²`);
    } else {
      reasoning.push(`Площадь территории: ${territoryArea.min}-${territoryArea.max} зданий`);
    }

    // Срок реализации на основе сложности
    let projectDuration = 90;
    if (courtyardComplexity === 'Очень сложно' || facadeComplexity === 'Очень сложно') {
      projectDuration = 180;
      reasoning.push(`Увеличенный срок реализации из-за высокой сложности`);
    } else if (courtyardComplexity === 'Сложно' || facadeComplexity === 'Сложно') {
      projectDuration = 120;
    } else {
      projectDuration = 90;
    }

    const confidence = Math.min(95, 70 + (analysis.buildings?.length || 0) * 5 + (totalArea > 0 ? 10 : 0));

    return {
      buildingCount,
      courtyardComplexity,
      environmentComplexity,
      facadeComplexity,
      territoryArea,
      projectDuration,
      confidence: Math.round(confidence),
      reasoning,
    };
  };

  const generateRecommendations = (data: any): AIRecommendations => {
    const reasoning: string[] = [];
    
    // Анализ количества зданий на основе описания
    let buildingCount = 1;
    const text = `${data.projectTitle} ${data.mainRequestText}`.toLowerCase();
    
    if (text.includes('комплекс') || text.includes('несколько') || text.includes('много')) {
      buildingCount = Math.min(5, Math.max(2, Math.floor(Math.random() * 4) + 2));
      reasoning.push(`Обнаружен комплекс зданий в описании проекта`);
    } else if (text.includes('одно') || text.includes('единичн')) {
      buildingCount = 1;
      reasoning.push(`Проект предполагает одно здание`);
    } else {
      buildingCount = Math.min(3, Math.max(1, Math.floor(Math.random() * 3) + 1));
      reasoning.push(`На основе анализа описания`);
    }

    // Анализ сложности на основе количества функций и описания
    const functionsCount = data.selectedFunctions?.length || 0;
    let courtyardComplexity = 'Просто';
    let environmentComplexity = 'Просто';
    let facadeComplexity = 'Просто';

    if (functionsCount > 5 || text.includes('сложн') || text.includes('премиум')) {
      courtyardComplexity = 'Сложно';
      environmentComplexity = 'Сложно';
      facadeComplexity = 'Сложно';
      reasoning.push(`Высокая сложность на основе количества функций (${functionsCount})`);
    } else if (functionsCount > 2 || text.includes('средн')) {
      courtyardComplexity = 'Средне';
      environmentComplexity = 'Средне';
      facadeComplexity = 'Средне';
      reasoning.push(`Средняя сложность проекта`);
    } else {
      reasoning.push(`Базовая сложность проекта`);
    }

    // Площадь территории на основе количества зданий
    const territoryArea = {
      min: buildingCount,
      max: Math.min(30, buildingCount * 3),
    };
    reasoning.push(`Площадь территории: ${territoryArea.min}-${territoryArea.max} зданий`);

    // Срок реализации на основе сложности
    let projectDuration = 90;
    if (courtyardComplexity === 'Очень сложно' || facadeComplexity === 'Очень сложно') {
      projectDuration = 180;
      reasoning.push(`Увеличенный срок реализации из-за высокой сложности`);
    } else if (courtyardComplexity === 'Сложно' || facadeComplexity === 'Сложно') {
      projectDuration = 120;
    } else {
      projectDuration = 90;
    }

    const confidence = Math.min(85, 60 + (data.attachments.filesCount * 5) + (functionsCount * 3));

    return {
      buildingCount,
      courtyardComplexity,
      environmentComplexity,
      facadeComplexity,
      territoryArea,
      projectDuration,
      confidence: Math.round(confidence),
      reasoning,
    };
  };

  const handleApply = () => {
    if (!recommendations) return;

    const params: QuoteCalculatorParams = {
      buildingCount: recommendations.buildingCount,
      courtyardComplexity: recommendations.courtyardComplexity as any,
      environmentComplexity: recommendations.environmentComplexity as any,
      facadeComplexity: recommendations.facadeComplexity as any,
      territoryArea: recommendations.territoryArea,
      projectDuration: recommendations.projectDuration,
      baseCost: project.pricing?.subtotal || 0,
    };

    onApplyRecommendations(params);
  };

  if (isAnalyzing) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <div>
            <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
              AI анализирует проект...
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-300">
              Анализ описания и прикрепленных файлов
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 p-4">
        <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
      </div>
    );
  }

  if (!recommendations) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-4"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100">
              Анализ AI
            </h3>
            <p className="text-xs text-blue-700 dark:text-blue-300">
              Уверенность: {recommendations.confidence}%
            </p>
          </div>
        </div>
      </div>

      {/* Поле выбора обучающих данных */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-blue-900 dark:text-blue-100 mb-2">
          Выбрать анализ из обучающих данных:
        </label>
        <select
          value={selectedTrainingDataId}
          onChange={(e) => setSelectedTrainingDataId(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0A0A0A] border border-blue-300 dark:border-blue-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={isLoadingTrainingData}
        >
          <option value="">Автоматический анализ проекта</option>
          {trainingDataList
            .filter(data => data.fileType === 'image' && data.annotation?.buildings)
            .map((data) => (
              <option key={data.id} value={data.id}>
                {data.fileName} {data.description ? `- ${data.description}` : ''}
              </option>
            ))}
        </select>
        {selectedTrainingDataId && selectedAnalysis && (
          <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
            Используется анализ: {selectedAnalysis.imageName}
          </p>
        )}
      </div>

      <div className="space-y-2 mb-4">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-blue-700 dark:text-blue-300">Зданий:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.buildingCount}
            </span>
          </div>
          <div>
            <span className="text-blue-700 dark:text-blue-300">Двор:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.courtyardComplexity}
            </span>
          </div>
          <div>
            <span className="text-blue-700 dark:text-blue-300">Окружение:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.environmentComplexity}
            </span>
          </div>
          <div>
            <span className="text-blue-700 dark:text-blue-300">Фасады:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.facadeComplexity}
            </span>
          </div>
          <div>
            <span className="text-blue-700 dark:text-blue-300">Площадь:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.territoryArea.min}-{recommendations.territoryArea.max}
            </span>
          </div>
          <div>
            <span className="text-blue-700 dark:text-blue-300">Срок:</span>
            <span className="ml-1 font-semibold text-blue-900 dark:text-blue-100">
              {recommendations.projectDuration} дн.
            </span>
          </div>
        </div>

        {recommendations.reasoning.length > 0 && (
          <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-700">
            <p className="text-xs font-medium text-blue-800 dark:text-blue-200 mb-1">
              Обоснование:
            </p>
            <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-0.5">
              {recommendations.reasoning.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1">
                  <span className="text-blue-500">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        onClick={handleApply}
        className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
      >
        Применить рекомендации
      </button>
    </motion.div>
  );
}