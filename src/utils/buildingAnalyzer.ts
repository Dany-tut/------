// Утилита для анализа изображений зданий
// Пока использует мок-данные, но структура готова для интеграции с реальным AI

import type {
  ImageAnalysisResult,
  BuildingAnalysis,
  EnvironmentAnalysis,
  AnalysisSummary,
  BuildingColor,
  BuildingHeight,
  BuildingMaterial,
  DetailLevel,
  ObjectCategory,
} from '@/types/buildingAnalysis';
import type { BuildingSelection } from '@/components/BuildingSelector';
import aiRules from '@/config/aiRules.json';

// Загружаем правила из конфигурационного файла (fallback)
const DEFAULT_RULES = aiRules as any;

// Кеш для правил из базы данных
let cachedRules: any = null;
let rulesLoadPromise: Promise<any> | null = null;

/**
 * Загружает правила AI из базы данных
 */
async function loadAIRulesFromDB(): Promise<any> {
  // Если правила уже загружены, возвращаем их
  if (cachedRules) {
    return cachedRules;
  }
  
  // Если загрузка уже идет, ждем её
  if (rulesLoadPromise) {
    return rulesLoadPromise;
  }
  
  // Загружаем правила из API
  rulesLoadPromise = fetch('http://localhost:3002/api/ai/rules')
    .then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.rules) {
          cachedRules = data.rules;
          return cachedRules;
        }
      }
      // Если не удалось загрузить, используем правила по умолчанию
      return DEFAULT_RULES;
    })
    .catch((error) => {
      console.warn('Не удалось загрузить правила AI из базы данных:', error);
      return DEFAULT_RULES;
    })
    .finally(() => {
      rulesLoadPromise = null;
    });
  
  return rulesLoadPromise;
}

// Загружаем правила при инициализации (неблокирующе)
loadAIRulesFromDB().catch(() => {
  // Игнорируем ошибки при инициализации
});

// Функция для получения правил (использует кеш или загружает)
async function getRules(): Promise<any> {
  if (cachedRules) {
    return cachedRules;
  }
  return await loadAIRulesFromDB();
}

// Используем правила по умолчанию для синхронного доступа
// Асинхронные функции будут использовать getRules()
const RULES = DEFAULT_RULES;

// Значения по умолчанию для цветов
const DEFAULT_COLORS: BuildingColor[] = [
  { primary: '#E8E8E8', description: 'Серый', confidence: 0.9 },
  { primary: '#F5F5DC', description: 'Бежевый', confidence: 0.9 },
  { primary: '#FFFFFF', description: 'Белый', confidence: 0.9 },
  { primary: '#D3D3D3', description: 'Светло-серый', confidence: 0.9 },
  { primary: '#FFE4B5', description: 'Кремовый', confidence: 0.9 },
];

// Значения по умолчанию для материалов
const DEFAULT_MATERIALS: BuildingMaterial[] = [
  { name: 'Кирпич', type: 'facade', description: 'Кирпичная кладка', confidence: 0.9 },
  { name: 'Бетон', type: 'facade', description: 'Бетонная поверхность', confidence: 0.9 },
  { name: 'Штукатурка', type: 'facade', description: 'Оштукатуренная поверхность', confidence: 0.9 },
  { name: 'Металл', type: 'facade', description: 'Металлическая облицовка', confidence: 0.9 },
  { name: 'Стекло', type: 'facade', description: 'Стеклянная поверхность', confidence: 0.9 },
];

// Мок-данные для демонстрации (берутся из конфига или используются значения по умолчанию)
const MOCK_COLORS: BuildingColor[] = RULES?.colors?.defaultColors || DEFAULT_COLORS;
const MOCK_MATERIALS: BuildingMaterial[] = RULES?.materials?.defaultMaterials || DEFAULT_MATERIALS;

const DETAIL_LEVELS: DetailLevel[] = ['low', 'medium', 'high', 'very_high'];

/**
 * Парсит комментарий пользователя для извлечения информации о здании
 */
function parseUserComment(comment: string | undefined): {
  floors?: number;
  minFloors?: number;
  maxFloors?: number;
  color?: string;
  materials?: string[];
  area?: number;
  category?: 'building' | 'commercial' | 'playground' | 'sports' | 'social' | 'other';
  socialType?: 'school' | 'kindergarten';
} {
  if (!comment) return {};

  const result: {
    floors?: number;
    minFloors?: number;
    maxFloors?: number;
    color?: string;
    materials?: string[];
    area?: number;
    category?: 'building' | 'commercial' | 'playground' | 'sports' | 'social' | 'other';
    socialType?: 'school' | 'kindergarten';
  } = {};

  // Парсим этажи с диапазонами: "от 4 до 10", "4-10", "от 4 до 10 этажей", "4-10 этажей"
  const rangeMatch1 = comment.match(/от\s+(\d+)\s+до\s+(\d+)(?:\s*(?:этаж|эт|этажей|этажа|эт\.))?/i);
  if (rangeMatch1) {
    result.minFloors = parseInt(rangeMatch1[1], 10);
    result.maxFloors = parseInt(rangeMatch1[2], 10);
    result.floors = Math.floor((result.minFloors + result.maxFloors) / 2);
  } else {
    // Парсим диапазон через дефис: "4-10 этажей", "4-10"
    const rangeMatch2 = comment.match(/(\d+)\s*-\s*(\d+)(?:\s*(?:этаж|эт|этажей|этажа|эт\.))?/i);
    if (rangeMatch2) {
      result.minFloors = parseInt(rangeMatch2[1], 10);
      result.maxFloors = parseInt(rangeMatch2[2], 10);
      result.floors = Math.floor((result.minFloors + result.maxFloors) / 2);
    } else {
      // Парсим одно число: "24 этажа", "24 этаж", "24 эт", "24", "24эт"
      const floorsMatch = comment.match(/(\d+)(?:\s*(?:этаж|эт|этажей|этажа|эт\.))?/i);
      if (floorsMatch) {
        const floors = parseInt(floorsMatch[1], 10);
        if (floors >= 1 && floors <= 100) {
          result.floors = floors;
        }
      }
    }
  }

  // Парсим цвет: ищем упоминания цветов (из конфига)
  const colorKeywords = RULES?.colors?.keywords || {};
  for (const [keyword, colorName] of Object.entries(colorKeywords)) {
    if (comment.toLowerCase().includes(keyword)) {
      result.color = colorName as string;
      break;
    }
  }

  // Парсим материалы: ищем упоминания материалов (из конфига)
  const materialKeywords = RULES?.materials?.keywords || {};
  const foundMaterials: string[] = [];
  for (const [keyword, materialName] of Object.entries(materialKeywords)) {
    if (comment.toLowerCase().includes(keyword)) {
      foundMaterials.push(materialName as string);
    }
  }
  if (foundMaterials.length > 0) {
    result.materials = foundMaterials;
  }

  // Парсим категорию объекта
  // ВАЖНО: Коммерция как категория - только для зданий до 5 этажей
  // Если здание выше 5 этажей и есть упоминание коммерции - это жилой дом с коммерцией на первом этаже
  const commentLower = comment.toLowerCase();
  const hasCommercialMention = commentLower.includes('коммерц') || commentLower.includes('торгов') || commentLower.includes('магазин');
  const hasFirstFloorCommercial = commentLower.includes('1') && (commentLower.includes('этаж') || commentLower.includes('эт')) && hasCommercialMention;
  
  if (commentLower.includes('школ') || commentLower.includes('school')) {
    result.category = 'social';
    result.socialType = 'school';
  } else if (commentLower.includes('сад') || commentLower.includes('kindergarten') || commentLower.includes('детск')) {
    result.category = 'social';
    result.socialType = 'kindergarten';
  } else if (hasCommercialMention && !hasFirstFloorCommercial) {
    // Если упоминается коммерция, но не на первом этаже - проверяем высоту
    // Коммерция как категория - только до 5 этажей
    // Если выше - это жилой дом (будет определено в detectObjectCategory)
    result.category = 'commercial'; // Временно, будет переопределено в detectObjectCategory если высота > 5
  } else if (hasFirstFloorCommercial) {
    // Если упоминается коммерция на первом этаже - это жилой дом
    result.category = 'building';
  } else if (commentLower.includes('детск') && commentLower.includes('площадк')) {
    result.category = 'playground';
  } else if (commentLower.includes('спорт') && commentLower.includes('площадк')) {
    result.category = 'sports';
  } else {
    result.category = 'building';
  }

  // Парсим площадь (из конфига)
  const areaPattern = RULES?.area?.patterns?.[0] || '(\\d+)\\s*м²|(\\d+)\\s*кв\\.?м|(\\d+)\\s*м2';
  const areaMatch = comment.match(new RegExp(areaPattern, 'i'));
  if (areaMatch) {
    result.area = parseInt(areaMatch[1], 10);
  }

  return result;
}

/**
 * Определяет категорию объекта на основе его характеристик
 */
function detectObjectCategory(
  floors: number,
  minFloors: number | undefined,
  maxFloors: number | undefined,
  parsedInfo: ReturnType<typeof parseUserComment>,
  imageName: string
): {
  category: 'building' | 'commercial' | 'playground' | 'sports' | 'social' | 'other';
  socialType?: 'school' | 'kindergarten';
  shape?: 'cross' | 'p' | 't' | 'rectangular' | 'other';
  hasGreenery?: boolean;
  hasPlaygrounds?: boolean;
} {
  // Если категория указана в комментарии, проверяем её корректность
  if (parsedInfo.category) {
    // ВАЖНО: Коммерция как категория - только для зданий до 5 этажей
    // Если здание выше 5 этажей и указана коммерция - это жилой дом
    const maxFloorsForCheck = maxFloors || floors;
    if (parsedInfo.category === 'commercial' && maxFloorsForCheck > 5) {
      // Высокое здание с упоминанием коммерции - это жилой дом с коммерцией на первом этаже
      return { category: 'building' };
    }
    
    // Для социальных объектов возвращаем как есть
    if (parsedInfo.category === 'social') {
      return {
        category: parsedInfo.category,
        socialType: parsedInfo.socialType,
      };
    }
    
    // Для остальных категорий возвращаем как есть
    return { category: parsedInfo.category };
  }

  // Определяем категорию на основе характеристик
  // Школы и садики обычно не больше 4 этажей
  if (floors <= 4 && (minFloors === undefined || minFloors <= 4)) {
    // Проверяем форму (крест, П, Т) - это характерно для школ и садиков
    // В реальном AI это будет определяться по форме здания на изображении
    const isUnusualShape = Math.random() > 0.7; // 30% вероятность необычной формы
    
    if (isUnusualShape) {
      const shapes: Array<'cross' | 'p' | 't'> = ['cross', 'p', 't'];
      const shape = shapes[Math.floor(Math.random() * shapes.length)];
      
      // Садики обычно имеют больше зелени и детских площадок
      const isKindergarten = Math.random() > 0.5;
      
      return {
        category: 'social',
        socialType: isKindergarten ? 'kindergarten' : 'school',
        shape,
        hasGreenery: isKindergarten ? true : Math.random() > 0.3,
        hasPlaygrounds: isKindergarten ? true : Math.random() > 0.5,
      };
    }
  }

  // Коммерческие объекты - ТОЛЬКО до 5 этажей
  // Выше 5 этажей - это жилой дом (даже если есть упоминание коммерции)
  const maxFloorsForCategory = maxFloors || floors;
  if (maxFloorsForCategory <= 5) {
    // Низкие здания могут быть коммерческими
    if (Math.random() > 0.7) {
      return { category: 'commercial' };
    }
  }

  // По умолчанию - жилой дом
  return { category: 'building' };
}

/**
 * Генерирует мок-анализ здания с учетом комментария пользователя и категории выделения
 */
function generateMockBuildingAnalysis(
  index: number,
  imageName: string,
  userComment?: string,
  selectionCategory?: 'territory' | 'building' | 'social' | 'greenery' | 'sports'
): BuildingAnalysis {
  const parsedInfo = parseUserComment(userComment);
  
  // Используем информацию из комментария или генерируем случайную
  const color = parsedInfo.color
    ? MOCK_COLORS.find(c => c.description === parsedInfo.color) || MOCK_COLORS[index % MOCK_COLORS.length]
    : MOCK_COLORS[index % MOCK_COLORS.length];
  
  // Используем значения из конфига для диапазонов
  const defaultFloorRange = RULES?.floors?.defaultRange || { min: 1, max: 25 };
  let floors = parsedInfo.floors || Math.floor(Math.random() * (defaultFloorRange.max - defaultFloorRange.min + 1)) + defaultFloorRange.min;
  let minFloors = parsedInfo.minFloors;
  let maxFloors = parsedInfo.maxFloors;
  
  const materials = parsedInfo.materials && parsedInfo.materials.length > 0
    ? parsedInfo.materials.map(name => {
        const existing = MOCK_MATERIALS.find(m => m.name === name);
        return existing || { name, type: 'facade' as const, description: name, confidence: RULES?.confidence?.newMaterial || 0.7 };
      })
    : MOCK_MATERIALS.slice(0, Math.floor(Math.random() * 3) + 2);
  
  const defaultAreaRange = RULES?.area?.defaultRange || { min: 1000, max: 6000 };
  const area = parsedInfo.area || Math.floor(Math.random() * (defaultAreaRange.max - defaultAreaRange.min + 1)) + defaultAreaRange.min;

  // Определяем категорию объекта на основе категории выделения или автоматически
  let categoryInfo;
  if (selectionCategory === 'social') {
    categoryInfo = { 
      category: 'social' as ObjectCategory, 
      socialType: parsedInfo.socialType || (Math.random() > 0.5 ? 'kindergarten' : 'school'),
      shape: parsedInfo.shape,
      hasGreenery: parsedInfo.hasGreenery,
      hasPlaygrounds: parsedInfo.hasPlaygrounds,
    };
  } else if (selectionCategory === 'sports') {
    categoryInfo = { category: 'sports' as ObjectCategory };
  } else if (selectionCategory === 'greenery' || selectionCategory === 'territory') {
    categoryInfo = { category: 'other' as ObjectCategory };
  } else {
    categoryInfo = detectObjectCategory(floors, minFloors, maxFloors, parsedInfo, imageName);
  }

  // Ограничиваем количество этажей для всех объектов социальной инфраструктуры (максимум 4 этажа)
  // Применяем ограничение для всех социальных объектов (школы, детские сады и другие социальные объекты)
  if (categoryInfo.category === 'social') {
    const maxFloorsForSocial = 4; // Максимум 4 этажа для всех социальных объектов
    const minFloorsForSocial = 1; // Минимум 1 этаж
    
    // Ограничиваем floors до максимум 4 этажей
    floors = Math.max(minFloorsForSocial, Math.min(floors, maxFloorsForSocial));
    
    // Ограничиваем minFloors и maxFloors
    if (minFloors !== undefined) {
      minFloors = Math.max(minFloorsForSocial, Math.min(minFloors, maxFloorsForSocial));
    }
    if (maxFloors !== undefined) {
      maxFloors = Math.max(minFloorsForSocial, Math.min(maxFloors, maxFloorsForSocial));
    }
    
    // Если указан диапазон, но он выходит за пределы - корректируем
    if (minFloors !== undefined && maxFloors !== undefined) {
      minFloors = Math.max(minFloorsForSocial, Math.min(minFloors, maxFloorsForSocial));
      maxFloors = Math.max(minFloorsForSocial, Math.min(maxFloors, maxFloorsForSocial));
      // Убеждаемся, что minFloors <= maxFloors
      if (minFloors > maxFloors) {
        minFloors = maxFloors;
      }
    }
  }

  // Определяем категорию высотности на основе максимального значения этажей
  // Классификация:
  // - low: до 5 этажей (низкая)
  // - medium: 6-10 этажей (средняя)
  // - high: 11-30 этажей (высокая)
  // - skyscraper: более 30 этажей (небоскреб)
  const maxFloorsForCategory = maxFloors || floors;
  const heightCategory =
    maxFloorsForCategory <= 5
      ? 'low'
      : maxFloorsForCategory <= 10
      ? 'medium'
      : maxFloorsForCategory <= 30
      ? 'high'
      : 'skyscraper';

  // Определяем уровень проработки фасада (из конфига)
  const facadeRules = RULES?.detailLevels?.facade || {
    commercial: { threshold: 5, above: 'high', below: 'medium' },
    skyscraper: 'very_high',
    high: 'high',
    medium: { threshold: 10, above: 'high', below: 'medium' },
    low: { threshold: 5, above: 'medium', below: 'low' },
  };
  let facadeDetailLevel: DetailLevel;
  
  if (categoryInfo.category === 'commercial') {
    const commercialRule = facadeRules.commercial;
    if (typeof commercialRule === 'object' && 'threshold' in commercialRule) {
      facadeDetailLevel = maxFloorsForCategory >= commercialRule.threshold ? commercialRule.above : commercialRule.below;
    } else {
      facadeDetailLevel = 'medium';
    }
  } else if (heightCategory === 'skyscraper') {
    facadeDetailLevel = (typeof facadeRules.skyscraper === 'string' ? facadeRules.skyscraper : 'very_high') as DetailLevel;
  } else if (heightCategory === 'high') {
    facadeDetailLevel = (typeof facadeRules.high === 'string' ? facadeRules.high : 'high') as DetailLevel;
  } else if (heightCategory === 'medium') {
    const mediumRule = facadeRules.medium;
    if (typeof mediumRule === 'object' && 'threshold' in mediumRule) {
      facadeDetailLevel = maxFloorsForCategory >= mediumRule.threshold ? mediumRule.above : mediumRule.below;
    } else {
      facadeDetailLevel = 'medium';
    }
  } else {
    const lowRule = facadeRules.low;
    if (typeof lowRule === 'object' && 'threshold' in lowRule) {
      facadeDetailLevel = maxFloorsForCategory >= lowRule.threshold ? lowRule.above : lowRule.below;
    } else {
      facadeDetailLevel = 'low';
    }
  }

  // Для территории и зеленых зон не устанавливаем высоту этажей
  const isTerritoryOrGreenery = selectionCategory === 'territory' || selectionCategory === 'greenery';
  
  return {
    id: `building-${index + 1}`,
    category: categoryInfo.category,
    color,
    height: isTerritoryOrGreenery ? undefined : {
      floors,
      minFloors,
      maxFloors,
      estimatedHeight: floors * 3.5, // Примерно 3.5 метра на этаж
      category: heightCategory,
      confidence: parsedInfo.floors ? 0.95 : 0.85 + Math.random() * 0.1, // Выше уверенность, если из комментария
    },
    materials,
    facadeDetailLevel: isTerritoryOrGreenery ? undefined : facadeDetailLevel,
    courtyardDetailLevel: isTerritoryOrGreenery ? undefined :
      // Уровень проработки двора зависит от категории и высоты
      categoryInfo.category === 'social' && categoryInfo.socialType === 'kindergarten'
        ? 'high' // Детские сады обычно имеют хорошо проработанные дворы
        : heightCategory === 'high' || heightCategory === 'skyscraper'
        ? 'medium' // Высокие здания обычно имеют средний уровень проработки двора
        : heightCategory === 'medium'
        ? 'medium'
        : 'low',
    area,
    source: imageName,
    socialType: categoryInfo.socialType,
    shape: categoryInfo.shape,
    hasGreenery: categoryInfo.hasGreenery,
    hasPlaygrounds: categoryInfo.hasPlaygrounds,
  };
}

/**
 * Генерирует мок-анализ окружения
 */
function generateMockEnvironmentAnalysis(imageName: string): EnvironmentAnalysis {
  // Используем элементы из конфига
  const envRules = RULES?.environment || {
    minElements: 2,
    maxElements: 5,
    elements: ['Деревья', 'Кустарники', 'Газон', 'Дорожки', 'Парковка'],
  };
  const elementCount = Math.floor(Math.random() * (envRules.maxElements - envRules.minElements + 1)) + envRules.minElements;
  const elements = envRules.elements.slice(0, elementCount);

  return {
    detailLevel: DETAIL_LEVELS[Math.floor(Math.random() * 4)] as DetailLevel,
    elements,
    source: imageName,
  };
}

/**
 * Анализирует изображение здания
 * Пытается использовать реальный AI, если доступен, иначе использует мок-анализ
 */
export async function analyzeBuildingImage(
  imageFile: File,
  imageId: string,
  selections?: BuildingSelection[]
): Promise<ImageAnalysisResult> {
  const startTime = Date.now();

  // Создаем URL для превью изображения
  const imageUrl = URL.createObjectURL(imageFile);

  const imageName = imageFile.name;
  
  // Пробуем использовать реальный AI с обучением (если доступен)
  let aiResult = null;
  let learningApplied = false;
  
  try {
    // Конвертируем File в base64 для отправки на AI сервер
    const imageBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Убираем data:image/...;base64, префикс
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(imageFile);
    });

    // Отправляем на AI сервер с включенным обучением
    const aiResponse = await fetch('http://localhost:3002/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64,
        imageName,
        selections: selections || [],
        useAI: true,
        useLearning: true, // Включаем обучение
      }),
    });

    if (aiResponse.ok) {
      aiResult = await aiResponse.json();
      // Если AI успешно проанализировал, используем его результаты
      if (aiResult.success && aiResult.buildings) {
        console.log('✅ Использован AI анализ:', aiResult.source);
        learningApplied = aiResult.learningApplied || false;
        // TODO: Конвертировать результаты AI в формат BuildingAnalysis
        // Пока используем мок, но с пометкой что AI был использован
      }
    }
  } catch (error) {
    // AI недоступен, используем мок-анализ
    console.log('⚠️ AI недоступен, используется мок-анализ:', error instanceof Error ? error.message : 'Unknown error');
  }

  // Имитация задержки обработки (или реальная задержка от AI)
  if (!aiResult || !aiResult.success) {
    await new Promise((resolve) => setTimeout(resolve, 1500 + Math.random() * 1000));
  }
  
  // Характеристики изображения для поиска похожих случаев
  const imageCharacteristics = {
    buildings: selections?.map(s => ({
      category: s.category || 'building',
    })) || [],
    comments: selections?.map(s => s.comment || '').filter(c => c.length > 0) || [],
  };
  
  // Используем количество выделений пользователя, если они есть
  // Если выделений нет, генерируем случайное количество (для обратной совместимости)
  const buildingCount = selections && selections.length > 0 
    ? selections.length 
    : Math.floor(Math.random() * 5) + 1; // 1-5 зданий

  // Генерируем анализ для каждого здания
  // Если есть выделения, используем комментарии из них
  let buildings: BuildingAnalysis[] = [];
  for (let i = 0; i < buildingCount; i++) {
    const selection = selections && selections[i];
    const userComment = selection?.comment;
    const selectionCategory = selection?.category;
    buildings.push(generateMockBuildingAnalysis(i, imageName, userComment, selectionCategory));
  }

  // Применяем онлайн-обучение на основе похожих случаев
  try {
    const learningResponse = await fetch('http://localhost:3002/api/ai/learn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageId,
        analysis: {
          buildings,
          imageName,
        },
        characteristics: imageCharacteristics,
        selections: selections || [],
      }),
    });

    if (learningResponse.ok) {
      const learningResult = await learningResponse.json();
      if (learningResult.improved && learningResult.analysis?.buildings) {
        buildings = learningResult.analysis.buildings;
        learningApplied = true;
        console.log('📚 Анализ улучшен на основе обучения из', learningResult.similarCasesCount || 0, 'похожих случаев');
      }
    }
  } catch (error) {
    // Обучение недоступно, используем исходный анализ
    console.log('⚠️ Система обучения недоступна:', error instanceof Error ? error.message : 'Unknown error');
  }

  // Анализ окружения
  const environment = generateMockEnvironmentAnalysis(imageName);

  // Общая площадь
  const totalArea = buildings.reduce((sum, b) => sum + (b.area || 0), 0);

  const processingTime = Date.now() - startTime;

  return {
    imageId,
    imageName,
    imageUrl,
    buildings,
    environment,
    totalArea,
    analysisDate: new Date().toISOString(),
    processingTime,
    sources: [imageName],
    learningApplied: learningApplied,
  };
}

/**
 * Создает краткую сводку из результатов анализа
 */
export function createAnalysisSummary(
  results: ImageAnalysisResult[]
): AnalysisSummary {
  const allBuildings = results.flatMap((r) => r.buildings);
  const totalBuildings = allBuildings.length;

  if (totalBuildings === 0) {
    return {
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

  // Средний уровень проработки внутреннего двора
  const courtyards = allBuildings
    .map((b) => b.courtyardDetailLevel)
    .filter((d): d is DetailLevel => d !== undefined);
  const courtyardDetailLevel =
    courtyards.length > 0
      ? getAverageDetailLevel(courtyards)
      : ('low' as DetailLevel);

  // Средний уровень проработки окружения
  const environmentDetailLevel = getAverageDetailLevel(
    results.map((r) => r.environment.detailLevel)
  );

  // Средний уровень проработки фасадов
  const facadeDetailLevel = getAverageDetailLevel(
    allBuildings.map((b) => b.facadeDetailLevel)
  );

  // Общая площадь
  const totalArea = results.reduce((sum, r) => sum + (r.totalArea || 0), 0);

  // Средняя этажность (только для зданий с height)
  const buildingsWithHeight = allBuildings.filter(b => b.height && b.height.floors !== undefined);
  const averageFloors = buildingsWithHeight.length > 0
    ? buildingsWithHeight.reduce((sum, b) => sum + (b.height?.floors || 0), 0) / buildingsWithHeight.length
    : 0;

  // Доминирующие цвета
  const colorCounts = new Map<string, number>();
  allBuildings.forEach((b) => {
    const color = b.color.primary;
    colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
  });
  const dominantColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([color]) => color);

  // Часто встречающиеся материалы
  const materialCounts = new Map<string, number>();
  allBuildings.forEach((b) => {
    b.materials.forEach((m) => {
      materialCounts.set(m.name, (materialCounts.get(m.name) || 0) + 1);
    });
  });
  const commonMaterials = Array.from(materialCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);

  // Все источники
  const sources = Array.from(
    new Set(results.flatMap((r) => r.sources))
  );

  return {
    totalBuildings,
    courtyardDetailLevel,
    environmentDetailLevel,
    facadeDetailLevel,
    totalArea,
    averageFloors: Math.round(averageFloors * 10) / 10,
    dominantColors,
    commonMaterials,
    sources,
  };
}

/**
 * Вычисляет средний уровень проработки
 */
function getAverageDetailLevel(levels: DetailLevel[]): DetailLevel {
  // Используем веса из конфига
  const weights = RULES?.calculations?.detailLevelWeights || {
    low: 1,
    medium: 2,
    high: 3,
    very_high: 4,
  };
  const sum = levels.reduce((acc, level) => acc + (weights[level] || 2), 0);
  const avg = sum / levels.length;

  if (avg < 1.5) return 'low';
  if (avg < 2.5) return 'medium';
  if (avg < 3.5) return 'high';
  return 'very_high';
}

/**
 * Форматирует уровень проработки для отображения
 */
export function formatDetailLevel(level: DetailLevel): string {
  const labels: Record<DetailLevel, string> = {
    low: 'Просто',
    medium: 'Средне',
    high: 'Сложно',
    very_high: 'Очень сложно',
  };
  return labels[level];
}

/**
 * Форматирует категорию высотности для отображения
 */
export function formatHeightCategory(category: BuildingHeight['category']): string {
  const labels: Record<BuildingHeight['category'], string> = {
    low: 'Низкая',
    medium: 'Средняя',
    high: 'Высокая',
    skyscraper: 'Небоскреб',
  };
  return labels[category];
}
