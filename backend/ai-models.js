// Интеграция с AI моделями для анализа изображений зданий

// Используем встроенный fetch (Node.js 18+)
// Если нет встроенного, можно использовать node-fetch (установить: npm install node-fetch)

// Конфигурация AI моделей
const AI_CONFIG = {
  // Hugging Face Inference API (бесплатный вариант)
  huggingFace: {
    enabled: process.env.HUGGINGFACE_API_KEY ? true : false,
    apiKey: process.env.HUGGINGFACE_API_KEY || '',
    // Модели для детекции объектов
    objectDetection: 'facebook/detr-resnet-50', // Детекция объектов
    // Модели для сегментации
    segmentation: 'facebook/detr-resnet-50-panoptic', // Сегментация
    // Модели для классификации
    classification: 'google/vit-base-patch16-224', // Классификация изображений
    // Специализированные модели для архитектуры
    architecture: {
      // YOLO для детекции окон, дверей, элементов фасада
      facadeElements: 'keremberke/yolov8m-building-segmentation', // Детекция элементов зданий
      // CLIP для понимания контекста (школы, садики, жилые дома)
      buildingType: 'openai/clip-vit-base-patch32', // Понимание типа здания
      // Сегментация для точного определения границ
      segmentation: 'facebook/mask2former-swin-base-ade-semantic', // Семантическая сегментация
    },
    baseUrl: 'https://api-inference.huggingface.co/models',
  },
  // OpenAI Vision API (платный, но более точный)
  openAI: {
    enabled: process.env.OPENAI_API_KEY ? true : false,
    apiKey: process.env.OPENAI_API_KEY || '',
    model: 'gpt-4-vision-preview',
    baseUrl: 'https://api.openai.com/v1',
  },
  // Fallback на мок-анализ
  useMock: !process.env.HUGGINGFACE_API_KEY && !process.env.OPENAI_API_KEY,
};

/**
 * Анализ изображения через Hugging Face API с детекцией архитектурных элементов
 * Определяет: здания, окна, двери, тип здания (школа, садик, жилой дом)
 */
async function analyzeWithHuggingFace(imageBuffer, imageName, selections = []) {
  if (!AI_CONFIG.huggingFace.enabled) {
    throw new Error('Hugging Face API не настроен. Установите HUGGINGFACE_API_KEY');
  }

  try {
    const results = {
      buildings: [],
      facadeElements: {
        windows: [],
        doors: [],
        balconies: [],
      },
      buildingTypes: [],
      rawDetections: [],
      model: 'huggingface',
    };

    // 1. Детекция объектов (здания)
    try {
      const detectionResponse = await fetch(
        `${AI_CONFIG.huggingFace.baseUrl}/${AI_CONFIG.huggingFace.objectDetection}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${AI_CONFIG.huggingFace.apiKey}`,
            'Content-Type': 'application/octet-stream',
          },
          body: imageBuffer,
        }
      );

      if (detectionResponse.ok) {
        const detections = await detectionResponse.json();
        results.rawDetections = detections;
        
        // Фильтруем здания
        results.buildings = detections
          .filter(d => {
            const label = d.label?.toLowerCase() || '';
            return label.includes('building') || 
                   label.includes('house') || 
                   label.includes('skyscraper') ||
                   label.includes('structure');
          })
          .map((detection, idx) => ({
            id: `building-${idx + 1}`,
            bbox: detection.box,
            confidence: detection.score,
            label: detection.label,
          }));
      }
    } catch (e) {
      console.warn('Ошибка детекции объектов:', e.message);
    }

    // 2. Детекция элементов фасада (окна, двери) - если модель доступна
    try {
      const facadeModel = AI_CONFIG.huggingFace.architecture?.facadeElements;
      if (facadeModel) {
        const facadeResponse = await fetch(
          `${AI_CONFIG.huggingFace.baseUrl}/${facadeModel}`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${AI_CONFIG.huggingFace.apiKey}`,
              'Content-Type': 'application/octet-stream',
            },
            body: imageBuffer,
          }
        );

        if (facadeResponse.ok) {
          const facadeDetections = await facadeResponse.json();
          
          // Парсим результаты детекции элементов
          (Array.isArray(facadeDetections) ? facadeDetections : [facadeDetections]).forEach(detection => {
            const label = (detection.label || '').toLowerCase();
            const element = {
              bbox: detection.box,
              confidence: detection.score,
              label: detection.label,
            };
            
            if (label.includes('window') || label.includes('окно')) {
              results.facadeElements.windows.push(element);
            } else if (label.includes('door') || label.includes('дверь')) {
              results.facadeElements.doors.push(element);
            } else if (label.includes('balcony') || label.includes('балкон')) {
              results.facadeElements.balconies.push(element);
            }
          });
        }
      }
    } catch (e) {
      console.warn('Ошибка детекции элементов фасада:', e.message);
    }

    return results;
  } catch (error) {
    console.error('Ошибка анализа через Hugging Face:', error);
    throw error;
  }
}

/**
 * Анализ изображения через OpenAI Vision API
 */
async function analyzeWithOpenAI(imageBuffer, imageName, userComments = []) {
  if (!AI_CONFIG.openAI.enabled) {
    throw new Error('OpenAI API не настроен. Установите OPENAI_API_KEY');
  }

  try {
    // Конвертируем buffer в base64
    const base64Image = imageBuffer.toString('base64');
    
    // Формируем промпт для анализа
    const commentsText = userComments.length > 0 
      ? `\n\nДополнительная информация от пользователя:\n${userComments.map(c => `- ${c.comment || ''}`).join('\n')}`
      : '';

    const prompt = `Ты архитектурный эксперт. Проанализируй это изображение ОЧЕНЬ ДЕТАЛЬНО и определи:

1. ВСЕ здания на изображении (каждое отдельное здание - это отдельный объект):
   - Подсчитай ТОЧНОЕ количество отдельных зданий
   - Для КАЖДОГО здания отдельно укажи:
     * id: уникальный номер (1, 2, 3...)
     * type: тип здания (жилой дом, жилой квартал, школа, детский сад, коммерция, офис, спорт, инфраструктура)
     * bbox: координаты bounding box в формате {xmin: число, ymin: число, xmax: число, ymax: число} - ОБЯЗАТЕЛЬНО укажи примерные координаты каждого здания на изображении (0-100% от размеров изображения)
     * floors: количество этажей (если видно)
     * color: цвет фасада
     * material: материалы (стекло, бетон, кирпич, клинкер, панель и т.д.)
     * area: примерная площадь в м² (если можно оценить)
     * windows: количество окон (примерно, если видно)
     * windowsDetails: массив окон с координатами [{bbox: {xmin, ymin, xmax, ymax}, floor: номер этажа}]
     * doors: количество дверей/входов (примерно, если видно)
     * doorsDetails: массив дверей с координатами [{bbox: {xmin, ymin, xmax, ymax}}]
     * hasBalconies: наличие балконов/лоджий (true/false)
     * balconiesDetails: массив балконов с координатами [{bbox: {xmin, ymin, xmax, ymax}}]
     * shape: форма здания (прямоугольное, Г-образное, П-образное, комплекс, башня и т.д.)
     * height: высота здания в метрах (если можно оценить)
     * entrances: количество входов/подъездов (если видно)
     * description: краткое описание здания

2. Структура территории (укажи координаты bbox для каждого элемента):
   - Жилые кварталы (группы жилых зданий) - bbox для каждого квартала
   - Образовательные учреждения (школы, детские сады) - bbox для каждого здания
   - Коммерческие здания - bbox для каждого здания
   - Спортивные объекты - bbox для каждого объекта
   - Инфраструктура (дороги, парковки, пешеходные зоны) - bbox для каждой зоны
   - Зеленые зоны (парки, скверы, газоны) - bbox для каждой зоны

3. Детализация территории:
   - Общее количество окон на всех зданиях
   - Общее количество этажей (сумма всех этажей всех зданий)
   - Плотность застройки (высокая, средняя, низкая)
   - Тип планировки (микрорайон, квартал, точечная застройка, комплексная застройка)
     - Наличие парковки (наземная, подземная, отсутствует)
     - Наличие детских площадок (количество, если видно)
   - Наличие спортивных площадок (количество, если видно)
   - Процент озеленения территории (примерно)
   - Площадь участка в м² (если можно оценить)
   - Наличие пешеходных зон (да/нет)

${commentsText}

ВАЖНО: Если на изображении много зданий, перечисли КАЖДОЕ отдельно. Не группируй их в один объект.
Ответь СТРОГО в формате JSON:
{
  "buildings": [
    {
      "id": 1,
      "type": "жилой дом" | "жилой квартал" | "школа" | "детский сад" | "коммерция" | "офис" | "спорт" | "инфраструктура",
      "bbox": {"xmin": число (0-100% от ширины), "ymin": число (0-100% от высоты), "xmax": число, "ymax": число},
      "floors": число,
      "color": "цвет",
      "material": "материал",
      "area": число (в м²),
      "windows": число,
      "windowsDetails": [{"bbox": {"xmin": число, "ymin": число, "xmax": число, "ymax": число}, "floor": число}],
      "doors": число,
      "doorsDetails": [{"bbox": {"xmin": число, "ymin": число, "xmax": число, "ymax": число}}],
      "hasBalconies": true/false,
      "balconiesDetails": [{"bbox": {"xmin": число, "ymin": число, "xmax": число, "ymax": число}}],
      "shape": "форма",
      "height": число (в метрах, если видно),
      "entrances": число (количество входов),
      "description": "краткое описание"
    }
  ],
  "territoryElements": [
    {
      "type": "школа" | "детский сад" | "спортивный комплекс" | "зеленая зона" | "парковка" | "дорога",
      "bbox": {"xmin": число, "ymin": число, "xmax": число, "ymax": число},
      "description": "описание"
    }
  ],
  "territory": {
    "layoutType": "тип планировки",
    "buildingDensity": "плотность застройки",
    "parking": {
      "type": "наземная" | "подземная" | "отсутствует"
    },
    "playgrounds": {
      "children": число,
      "sports": число
    },
    "greenery": {
      "percentage": число (процент озеленения),
      "hasPedestrianZones": true/false
    },
    "siteArea": число (площадь участка в м²) или null
  },
  "summary": {
    "totalBuildings": число,
    "totalWindows": число,
    "totalFloors": число,
    "residentialQuarters": число,
    "educationalBuildings": число,
    "commercialBuildings": число,
    "schoolsCount": число
  }
}`;

    const response = await fetch(`${AI_CONFIG.openAI.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AI_CONFIG.openAI.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_CONFIG.openAI.model,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    const data = await response.json();
    const analysisText = data.choices[0]?.message?.content || '{}';
    
    // Парсим JSON из ответа
    let analysis;
    try {
      // Извлекаем JSON из текста (может быть обернут в markdown)
      const jsonMatch = analysisText.match(/```json\n([\s\S]*?)\n```/) || 
                       analysisText.match(/```\n([\s\S]*?)\n```/) ||
                       [null, analysisText];
      analysis = JSON.parse(jsonMatch[1] || jsonMatch[0] || '{}');
    } catch (e) {
      console.error('Ошибка парсинга ответа OpenAI:', e);
      analysis = { buildings: [] };
    }

    // Обрабатываем ответ с учетом summary
    let buildings = analysis.buildings || [];
    const summary = analysis.summary || {};
    const territoryElements = analysis.territoryElements || [];
    
    // Нормализуем bbox координаты для каждого здания
    // OpenAI может вернуть координаты в процентах (0-100) или в пикселях
    // Мы оставляем их как есть, но добавляем флаг isPercentage для фронтенда
    buildings = buildings.map(building => {
      if (building.bbox) {
        // Если координаты больше 100, скорее всего это пиксели
        // Если меньше или равны 100, скорее всего это проценты
        const isLikelyPercentage = building.bbox.xmax <= 100 && building.bbox.ymax <= 100;
        
        return {
          ...building,
          bbox: {
            ...building.bbox,
            // Сохраняем как есть, фронтенд определит формат
            isPercentage: isLikelyPercentage,
          },
        };
      }
      return building;
    });
    
    return {
      buildings: buildings,
      territory: analysis.territory || null,
      territoryElements: territoryElements,
      summary: summary,
      rawResponse: analysisText,
      model: 'openai',
    };
  } catch (error) {
    console.error('Ошибка анализа через OpenAI:', error);
    throw error;
  }
}

/**
 * Гибридный анализ: комбинирует AI и правила
 * Теперь с улучшенной детекцией окон, дверей, школ, садиков
 */
export async function analyzeImageWithAI(
  imageBuffer,
  imageName,
  selections = [],
  useAI = true
) {
  // Если AI не настроен или отключен, используем мок
  if (AI_CONFIG.useMock || !useAI) {
    return null; // Вернет null, чтобы использовать мок-анализ
  }

  try {
    const userComments = selections.map(s => ({
      comment: s.comment,
      category: s.category,
    }));

    // Гибридный подход: OpenAI для детального анализа + HuggingFace для точных bbox
    let openAIResult = null;
    let huggingFaceResult = null;

    // 1. Получаем детальный анализ от OpenAI
    if (AI_CONFIG.openAI.enabled) {
      try {
        openAIResult = await analyzeWithOpenAI(imageBuffer, imageName, userComments);
      } catch (error) {
        console.warn('OpenAI анализ не удался:', error.message);
      }
    }

    // 2. Получаем точные bbox от HuggingFace
    if (AI_CONFIG.huggingFace.enabled) {
      try {
        huggingFaceResult = await analyzeWithHuggingFace(imageBuffer, imageName, selections);
      } catch (error) {
        console.warn('Hugging Face анализ не удался:', error.message);
      }
    }

    // 3. Объединяем результаты
    if (openAIResult && huggingFaceResult) {
      // Объединяем: детальный анализ OpenAI + точные bbox от HuggingFace
      const mergedBuildings = openAIResult.buildings.map((building, idx) => {
        // Ищем соответствующий bbox от HuggingFace
        const hfBuilding = huggingFaceResult.buildings[idx];
        if (hfBuilding && hfBuilding.bbox) {
          // Конвертируем bbox из формата HuggingFace (xmin, ymin, xmax, ymax) в наш формат
          const hfBbox = hfBuilding.bbox;
          building.bbox = {
            xmin: hfBbox.xmin || 0,
            ymin: hfBbox.ymin || 0,
            xmax: hfBbox.xmax || 0,
            ymax: hfBbox.ymax || 0,
          };
        }
        return building;
      });

      // Добавляем элементы фасада от HuggingFace
      return {
        ...openAIResult,
        buildings: mergedBuildings,
        facadeElements: huggingFaceResult.facadeElements || {
          windows: [],
          doors: [],
          balconies: [],
        },
        source: 'hybrid',
        enhanced: true,
      };
    }

    // Если есть только OpenAI результат
    if (openAIResult) {
      return {
        ...openAIResult,
        source: 'openai',
        enhanced: true,
      };
    }

    // Если есть только HuggingFace результат
    if (huggingFaceResult) {
      return {
        ...huggingFaceResult,
        source: 'huggingface',
        enhanced: true,
      };
    }

    // Если оба не сработали, возвращаем null для fallback на мок
    return null;
  } catch (error) {
    console.error('Ошибка AI анализа:', error);
    return null; // Fallback на мок
  }
}

/**
 * Проверка доступности AI сервисов
 */
export function getAIServiceStatus() {
  return {
    huggingFace: {
      enabled: AI_CONFIG.huggingFace.enabled,
      configured: !!AI_CONFIG.huggingFace.apiKey,
    },
    openAI: {
      enabled: AI_CONFIG.openAI.enabled,
      configured: !!AI_CONFIG.openAI.apiKey,
    },
    useMock: AI_CONFIG.useMock,
    activeService: AI_CONFIG.openAI.enabled 
      ? 'openai' 
      : AI_CONFIG.huggingFace.enabled 
      ? 'huggingface' 
      : 'mock',
  };
}
