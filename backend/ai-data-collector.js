// Автоматический сбор изображений зданий и генпланов из интернета
import 'dotenv/config'; // Загружаем переменные окружения из .env
import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import db, { USE_POSTGRES } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Конфигурация источников данных
const DATA_SOURCES = {
  unsplash: {
    enabled: process.env.UNSPLASH_ACCESS_KEY ? true : false,
    accessKey: process.env.UNSPLASH_ACCESS_KEY || '',
    baseUrl: 'https://api.unsplash.com',
  },
  pexels: {
    enabled: process.env.PEXELS_API_KEY ? true : false,
    apiKey: process.env.PEXELS_API_KEY || '',
    baseUrl: 'https://api.pexels.com/v1',
  },
  pixabay: {
    enabled: process.env.PIXABAY_API_KEY ? true : false,
    apiKey: process.env.PIXABAY_API_KEY || '',
    baseUrl: 'https://pixabay.com/api',
  },
  flickr: {
    enabled: process.env.FLICKR_API_KEY ? true : false,
    apiKey: process.env.FLICKR_API_KEY || '',
    baseUrl: 'https://api.flickr.com/services/rest',
  },
  // Google Custom Search (требует API ключ)
  google: {
    enabled: process.env.GOOGLE_API_KEY && process.env.GOOGLE_CX ? true : false,
    apiKey: process.env.GOOGLE_API_KEY || '',
    cx: process.env.GOOGLE_CX || '',
    baseUrl: 'https://www.googleapis.com/customsearch/v1',
  },
  // Яндекс.Картинки (через Yandex Search API или парсинг)
  yandex: {
    enabled: process.env.YANDEX_API_KEY ? true : false,
    apiKey: process.env.YANDEX_API_KEY || '',
    // Используем официальный API или парсинг HTML
    useApi: process.env.YANDEX_API_KEY ? true : false,
    baseUrl: 'https://yandex.ru/images/search',
    apiUrl: 'https://yandex.com/search/xml', // Yandex Search API (устаревший, но работает)
  },
};

// Ключевые слова для поиска - специфичные для ЖК и генпланов
// Важно: здания должны быть с уровня земли, видны целиком и во всю высоту
const SEARCH_KEYWORDS = [
  // ЖК и жилые комплексы - с уровня земли, целиком
  'residential complex ground level view',
  'housing development full height building',
  'apartment building complete facade view',
  'residential building ground level facade',
  'building facade ground level complete',
  'full building view ground level',
  'complete building facade ground view',
  'жилой комплекс с уровня земли',
  'жк фасад целиком',
  'здание целиком с земли',
  'фасад здания с уровня земли',
  'здание во всю высоту',
  'полный вид здания',
  
  // Генпланы районов
  'district masterplan',
  'neighborhood plan',
  'urban district layout',
  'residential district plan',
  'генплан района',
  'генплан микрорайона',
  'планировка района',
  'генплан застройки района',
  
  // Инфраструктура ЖК
  'residential complex with infrastructure ground view',
  'housing development with facilities full view',
  'residential area with amenities complete',
  'жк с детским садом фасад',
  'жк со школой целиком',
  'жилой комплекс инфраструктура вид с земли',
  'генплан жк с инфраструктурой',
  
  // Исключаем высотки и небоскребы - используем отрицательные термины в запросах
  'low-rise residential complex ground level',
  'mid-rise housing development full facade',
  'residential complex not skyscraper ground view',
  'малоэтажная застройка с уровня земли',
  'среднеэтажная застройка целиком',
  'жилой комплекс не высотка фасад',
  
  // Дополнительные запросы для полного вида зданий
  'building elevation complete view',
  'building facade full height ground level',
  'residential building complete view',
  'apartment building full facade',
  'фасад здания полностью',
  'здание полностью видно',
  'полный фасад здания',
];

/**
 * Инициализация таблицы для автособранных данных
 */
async function ensureTableExists() {
  const createTableQuery = USE_POSTGRES
    ? `
      CREATE TABLE IF NOT EXISTS auto_collected_data (
        id SERIAL PRIMARY KEY,
        source TEXT NOT NULL,
        sourceUrl TEXT,
        imageUrl TEXT NOT NULL,
        fileName TEXT,
        fileUrl TEXT,
        engineerStatus TEXT DEFAULT 'pending',
        engineerConfidence REAL DEFAULT 0.0,
        engineerNotes TEXT,
        analysisId INTEGER,
        autoAnalyzed BOOLEAN DEFAULT FALSE,
        analysisStatus TEXT DEFAULT 'pending',
        analysisProgress INTEGER DEFAULT 0,
        keywords TEXT,
        objectType TEXT,
        qualityScore REAL,
        relevanceScore REAL,
        managerStatus TEXT,
        managerNotes TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      -- Добавляем колонки если их нет
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='auto_collected_data' AND column_name='managerStatus') THEN
          ALTER TABLE auto_collected_data ADD COLUMN "managerStatus" TEXT;
          ALTER TABLE auto_collected_data ADD COLUMN "managerNotes" TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='auto_collected_data' AND column_name='managerEditedAt') THEN
          ALTER TABLE auto_collected_data ADD COLUMN "managerEditedAt" TIMESTAMP;
        END IF;
      END $$;
    `
    : `
      CREATE TABLE IF NOT EXISTS auto_collected_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source TEXT NOT NULL,
        sourceUrl TEXT,
        imageUrl TEXT NOT NULL,
        fileName TEXT,
        fileUrl TEXT,
        engineerStatus TEXT DEFAULT 'pending',
        engineerConfidence REAL DEFAULT 0.0,
        engineerNotes TEXT,
        analysisId INTEGER,
        autoAnalyzed INTEGER DEFAULT 0,
        analysisStatus TEXT DEFAULT 'pending',
        analysisProgress INTEGER DEFAULT 0,
        keywords TEXT,
        objectType TEXT,
        qualityScore REAL,
        relevanceScore REAL,
        managerStatus TEXT,
        managerNotes TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `;
  
  // Выполняем создание таблицы
  await db.exec(createTableQuery);
  
  // Добавляем колонки если их нет (только для SQLite)
  if (!USE_POSTGRES) {
    const addColumnIfNotExists = async (columnName, columnType) => {
      try {
        await db.exec(`ALTER TABLE auto_collected_data ADD COLUMN ${columnName} ${columnType}`);
      } catch (e) {
        // Колонка уже существует - игнорируем ошибку
        if (!e.message.includes('duplicate column')) {
          console.warn(`Не удалось добавить колонку ${columnName}:`, e.message);
        }
      }
    };
    
    await addColumnIfNotExists('managerStatus', 'TEXT');
    await addColumnIfNotExists('managerNotes', 'TEXT');
    await addColumnIfNotExists('analysisStatus', 'TEXT');
    await addColumnIfNotExists('analysisProgress', 'INTEGER');
    await addColumnIfNotExists('analysisDetails', 'TEXT');
    await addColumnIfNotExists('managerEditedAt', 'DATETIME');
  }
  
  await db.exec(createTableQuery);
  console.log('✅ Таблица auto_collected_data инициализирована');
}

/**
 * Сбор изображений с Unsplash
 */
async function collectFromUnsplash(keywords, perPage = 10) {
  if (!DATA_SOURCES.unsplash.enabled) {
    console.log('⚠️ Unsplash API не настроен. Установите UNSPLASH_ACCESS_KEY');
    return [];
  }

  const images = [];
  
  for (const keyword of keywords.slice(0, 3)) { // Ограничиваем для начала
    try {
      const url = `${DATA_SOURCES.unsplash.baseUrl}/search/photos?query=${encodeURIComponent(keyword)}&per_page=${perPage}&client_id=${DATA_SOURCES.unsplash.accessKey}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn(`Ошибка при запросе к Unsplash для "${keyword}": ${response.statusText}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data.results) {
        for (const photo of data.results) {
          images.push({
            source: 'unsplash',
            sourceUrl: photo.links.html,
            imageUrl: photo.urls.regular, // или photo.urls.full для лучшего качества
            fileName: `${photo.id}.jpg`,
            keywords: JSON.stringify([keyword]),
            metadata: {
              author: photo.user.name,
              authorUrl: photo.user.links.html,
              description: photo.description || photo.alt_description || '',
              likes: photo.likes,
              width: photo.width,
              height: photo.height,
            },
          });
        }
      }
      
      // Задержка между запросами (Unsplash лимит: 50 запросов в час)
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Ошибка при сборе с Unsplash для "${keyword}":`, error.message);
    }
  }
  
  return images;
}

/**
 * Сбор изображений с Pexels (бесплатный, проще чем Unsplash)
 */
async function collectFromPexels(keywords, perPage = 10, page = 1) {
  if (!DATA_SOURCES.pexels.enabled) {
    return [];
  }

  const images = [];
  
  for (const keyword of keywords.slice(0, 3)) {
    try {
      const url = `${DATA_SOURCES.pexels.baseUrl}/search?query=${encodeURIComponent(keyword)}&per_page=${perPage}&page=${page}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': DATA_SOURCES.pexels.apiKey,
        },
      });
      
      if (!response.ok) {
        console.warn(`Ошибка при запросе к Pexels для "${keyword}": ${response.statusText}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data.photos) {
        for (const photo of data.photos) {
          images.push({
            source: 'pexels',
            sourceUrl: photo.url,
            imageUrl: photo.src.large,
            fileName: `${photo.id}.jpg`,
            keywords: JSON.stringify([keyword]),
            metadata: {
              author: photo.photographer,
              authorUrl: photo.photographer_url,
              description: photo.alt || '',
              width: photo.width,
              height: photo.height,
            },
          });
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`Ошибка при сборе с Pexels для "${keyword}":`, error.message);
    }
  }
  
  return images;
}

/**
 * Сбор изображений с Pixabay (бесплатный, не требует регистрации для тестирования)
 */
async function collectFromPixabay(keywords, perPage = 10, page = 1) {
  if (!DATA_SOURCES.pixabay.enabled) {
    return [];
  }

  const images = [];
  
  for (const keyword of keywords.slice(0, 3)) {
    try {
      const url = `${DATA_SOURCES.pixabay.baseUrl}/?key=${DATA_SOURCES.pixabay.apiKey}&q=${encodeURIComponent(keyword)}&image_type=photo&category=buildings&per_page=${perPage}&page=${page}&safesearch=true`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn(`Ошибка при запросе к Pixabay для "${keyword}": ${response.statusText}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data.hits) {
        for (const photo of data.hits) {
          images.push({
            source: 'pixabay',
            sourceUrl: photo.pageURL,
            imageUrl: photo.largeImageURL,
            fileName: `${photo.id}.jpg`,
            keywords: JSON.stringify([keyword]),
            metadata: {
              author: photo.user,
              authorUrl: `https://pixabay.com/users/${photo.user}-${photo.user_id}/`,
              description: photo.tags || '',
              likes: photo.likes,
              downloads: photo.downloads,
              width: photo.imageWidth,
              height: photo.imageHeight,
            },
          });
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error(`Ошибка при сборе с Pixabay для "${keyword}":`, error.message);
    }
  }
  
  return images;
}

/**
 * Сбор изображений с Flickr (требует API ключ, но проще получить)
 */
async function collectFromFlickr(keywords, perPage = 10) {
  if (!DATA_SOURCES.flickr.enabled) {
    return [];
  }

  const images = [];
  
  for (const keyword of keywords.slice(0, 3)) {
    try {
      const url = `${DATA_SOURCES.flickr.baseUrl}/?method=flickr.photos.search&api_key=${DATA_SOURCES.flickr.apiKey}&text=${encodeURIComponent(keyword)}&per_page=${perPage}&format=json&nojsoncallback=1&content_type=1&media=photos&sort=relevance`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn(`Ошибка при запросе к Flickr для "${keyword}": ${response.statusText}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data.photos && data.photos.photo) {
        for (const photo of data.photos.photo) {
          const imageUrl = `https://live.staticflickr.com/${photo.server}/${photo.id}_${photo.secret}_b.jpg`;
          const sourceUrl = `https://www.flickr.com/photos/${photo.owner}/${photo.id}`;
          
          images.push({
            source: 'flickr',
            sourceUrl: sourceUrl,
            imageUrl: imageUrl,
            fileName: `${photo.id}.jpg`,
            keywords: JSON.stringify([keyword]),
            metadata: {
              title: photo.title,
              owner: photo.owner,
              width: 1024,
              height: 768,
            },
          });
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`Ошибка при сборе с Flickr для "${keyword}":`, error.message);
    }
  }
  
  return images;
}

/**
 * Сбор изображений с Яндекс.Картинок
 * Использует парсинг HTML страницы поиска (с предупреждением о возможных ограничениях)
 * 
 * ВАЖНО: Парсинг HTML может нарушать условия использования Яндекс.
 * Рекомендуется использовать официальный Yandex Search API (требует регистрации)
 */
async function collectFromYandex(keywords, perPage = 20) {
  const images = [];
  
  // Предупреждение: парсинг HTML может нарушать ToS Яндекс
  console.log('⚠️  Внимание: Используется парсинг Яндекс.Картинок. Это может нарушать условия использования.');
  console.log('💡 Рекомендуется использовать официальный Yandex Search API (требует регистрации и API ключ)');
  console.log('📖 Документация: https://yandex.cloud/ru/docs/search-api/');
  
  for (const keyword of keywords.slice(0, 3)) {
    try {
      // Формируем URL для поиска
      const searchUrl = `https://yandex.ru/images/search?text=${encodeURIComponent(keyword)}&type=photo&isize=large`;
      
      console.log(`🔍 Ищу изображения в Яндекс.Картинках для "${keyword}"...`);
      
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
          'Referer': 'https://yandex.ru/',
        },
        redirect: 'follow',
      });
      
      if (!response.ok) {
        console.warn(`⚠️  Ошибка при запросе к Яндекс.Картинкам для "${keyword}": ${response.status} ${response.statusText}`);
        console.warn(`   URL: ${searchUrl}`);
        continue;
      }
      
      const html = await response.text();
      
      if (!html || html.length < 100) {
        console.warn(`⚠️  Получен слишком короткий ответ от Яндекс.Картинок для "${keyword}"`);
        continue;
      }
      
      // Парсим JSON данные из HTML (Яндекс встраивает данные в script теги)
      // Ищем паттерн с данными изображений - Яндекс использует JSON в script тегах
      const jsonPatterns = [
        /"images":\s*(\[[\s\S]*?\])/,
        /"serpItem":\s*(\[[\s\S]*?\])/,
        /"preview":\s*\{[\s\S]*?"url":\s*"([^"]+)"/g,
      ];
      
      let foundImages = false;
      
      // Пробуем найти JSON с изображениями
      for (const pattern of jsonPatterns) {
        const match = html.match(pattern);
        if (match) {
          try {
            if (match[1] && match[1].startsWith('[')) {
              const imagesData = JSON.parse(match[1]);
              if (Array.isArray(imagesData) && imagesData.length > 0) {
                for (const img of imagesData.slice(0, perPage)) {
                  const imageUrl = img.orig || img.url || img.thumb || img.preview;
                  if (imageUrl && imageUrl.startsWith('http')) {
                    images.push({
                      source: 'yandex',
                      sourceUrl: searchUrl,
                      imageUrl: imageUrl,
                      fileName: `${img.id || Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
                      keywords: JSON.stringify([keyword]),
                      metadata: {
                        title: img.title || img.snippet || keyword,
                        width: img.width || 0,
                        height: img.height || 0,
                      },
                    });
                  }
                }
                foundImages = true;
                break;
              }
            }
          } catch (parseError) {
            // Продолжаем поиск другими методами
          }
        }
      }
      
      // Альтернативный метод: парсим через регулярные выражения для URL изображений
      if (!foundImages) {
        console.log(`   Пробую альтернативный метод парсинга для "${keyword}"...`);
        const imageUrlRegex = /"url":\s*"([^"]+)"|"orig":\s*"([^"]+)"|"preview":\s*"([^"]+)"|data-src="([^"]+)"|src="(https:\/\/[^"]+\.(jpg|jpeg|png|webp))"/gi;
        let match;
        let count = 0;
        const seenUrls = new Set();
        
        while ((match = imageUrlRegex.exec(html)) !== null && count < perPage) {
          const imageUrl = (match[1] || match[2] || match[3] || match[4] || match[5])
            ?.replace(/\\\//g, '/')
            ?.replace(/\\u002F/g, '/');
          
          if (imageUrl && 
              imageUrl.startsWith('http') && 
              !seenUrls.has(imageUrl) &&
              (imageUrl.includes('img') || imageUrl.match(/\.(jpg|jpeg|png|webp)/i))) {
            seenUrls.add(imageUrl);
            images.push({
              source: 'yandex',
              sourceUrl: searchUrl,
              imageUrl: imageUrl,
              fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
              keywords: JSON.stringify([keyword]),
              metadata: {
                title: keyword,
                width: 0,
                height: 0,
              },
            });
            count++;
          }
        }
        
        if (count > 0) {
          console.log(`   ✅ Найдено ${count} изображений альтернативным методом`);
        } else {
          console.warn(`   ⚠️  Не удалось найти изображения для "${keyword}"`);
          console.warn(`   Длина HTML: ${html.length} символов`);
        }
      } else {
        console.log(`   ✅ Найдено ${images.filter(img => img.keywords === JSON.stringify([keyword])).length} изображений`);
      }
      
      // Задержка между запросами (чтобы не перегружать сервер)
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Ошибка при сборе с Яндекс.Картинок для "${keyword}":`, error.message);
      console.error(`   Stack:`, error.stack);
    }
  }
  
  console.log(`📊 Всего собрано ${images.length} изображений с Яндекс.Картинок`);
  return images;
}

/**
 * Сбор изображений с Google Images
 * ВАЖНО: Парсинг HTML может нарушать условия использования Google.
 */
async function collectFromGoogleImages(keywords, perPage = 20) {
  const images = [];
  
  console.log('⚠️  Внимание: Используется парсинг Google Images. Это может нарушать условия использования Google.');
  
  for (const keyword of keywords.slice(0, 3)) {
    try {
      // Формируем URL для поиска
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(keyword)}&tbm=isch&tbs=isz:l`;
      
      console.log(`🔍 Ищу изображения в Google Images для "${keyword}"...`);
      
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
          'Referer': 'https://www.google.com/',
        },
        redirect: 'follow',
      });
      
      if (!response.ok) {
        console.warn(`⚠️  Ошибка при запросе к Google Images для "${keyword}": ${response.status} ${response.statusText}`);
        continue;
      }
      
      const html = await response.text();
      
      if (!html || html.length < 100) {
        console.warn(`⚠️  Получен слишком короткий ответ от Google Images для "${keyword}"`);
        continue;
      }
      
      // Парсим изображения из HTML Google Images
      // Google использует data-src или src для изображений
      const imageUrlRegex = /\["(https:\/\/[^"]+\.(jpg|jpeg|png|webp))"/gi;
      let match;
      let count = 0;
      const seenUrls = new Set();
      
      while ((match = imageUrlRegex.exec(html)) !== null && count < perPage) {
        const imageUrl = match[1];
        
        if (imageUrl && 
            imageUrl.startsWith('http') && 
            !seenUrls.has(imageUrl) &&
            !imageUrl.includes('googleusercontent.com/url?') &&
            !imageUrl.includes('gstatic.com')) {
          seenUrls.add(imageUrl);
          images.push({
            source: 'google',
            sourceUrl: searchUrl,
            imageUrl: imageUrl,
            fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
            keywords: JSON.stringify([keyword]),
            metadata: {
              title: keyword,
              width: 0,
              height: 0,
            },
          });
          count++;
        }
      }
      
      // Альтернативный метод: ищем в JSON данных
      if (count === 0) {
        const jsonPattern = /AF_initDataCallback\([\s\S]*?\);/g;
        let jsonMatch;
        while ((jsonMatch = jsonPattern.exec(html)) !== null && count < perPage) {
          try {
            const jsonStr = jsonMatch[0].replace(/AF_initDataCallback\(|\);$/g, '');
            const data = JSON.parse(jsonStr);
            // Рекурсивно ищем URL изображений в JSON
            const findImageUrls = (obj) => {
              if (typeof obj === 'string' && obj.match(/^https:\/\/[^"]+\.(jpg|jpeg|png|webp)/i)) {
                if (!seenUrls.has(obj) && !obj.includes('googleusercontent.com/url?')) {
                  seenUrls.add(obj);
                  images.push({
                    source: 'google',
                    sourceUrl: searchUrl,
                    imageUrl: obj,
                    fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
                    keywords: JSON.stringify([keyword]),
                    metadata: {
                      title: keyword,
                      width: 0,
                      height: 0,
                    },
                  });
                  count++;
                }
              } else if (Array.isArray(obj)) {
                obj.forEach(findImageUrls);
              } else if (typeof obj === 'object' && obj !== null) {
                Object.values(obj).forEach(findImageUrls);
              }
            };
            findImageUrls(data);
          } catch (e) {
            // Продолжаем поиск
          }
        }
      }
      
      if (count > 0) {
        console.log(`   ✅ Найдено ${count} изображений с Google Images`);
      } else {
        console.warn(`   ⚠️  Не удалось найти изображения для "${keyword}"`);
      }
      
      // Задержка между запросами
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Ошибка при сборе с Google Images для "${keyword}":`, error.message);
    }
  }
  
  console.log(`📊 Всего собрано ${images.length} изображений с Google Images`);
  return images;
}

/**
 * Парсинг изображений с произвольного сайта
 */
async function collectFromCustomWebsite(url, keywords = []) {
  const images = [];
  
  try {
    console.log(`🔍 Парсинг изображений с сайта: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      },
      redirect: 'follow',
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const html = await response.text();
    
    // Ищем все изображения на странице
    const imageRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
    const dataSrcRegex = /<img[^>]+data-src=["']([^"']+)["'][^>]*>/gi;
    const backgroundImageRegex = /background-image:\s*url\(["']?([^"')]+)["']?\)/gi;
    
    const seenUrls = new Set();
    
    // Парсим обычные img теги
    let match;
    while ((match = imageRegex.exec(html)) !== null) {
      const imageUrl = match[1];
      if (imageUrl && imageUrl.startsWith('http') && !seenUrls.has(imageUrl)) {
        seenUrls.add(imageUrl);
        images.push({
          source: 'custom',
          sourceUrl: url,
          imageUrl: imageUrl,
          fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          keywords: JSON.stringify(keywords),
          metadata: {
            title: `Изображение с ${new URL(url).hostname}`,
            width: 0,
            height: 0,
          },
        });
      }
    }
    
    // Парсим data-src атрибуты
    while ((match = dataSrcRegex.exec(html)) !== null) {
      const imageUrl = match[1];
      if (imageUrl && imageUrl.startsWith('http') && !seenUrls.has(imageUrl)) {
        seenUrls.add(imageUrl);
        images.push({
          source: 'custom',
          sourceUrl: url,
          imageUrl: imageUrl,
          fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          keywords: JSON.stringify(keywords),
          metadata: {
            title: `Изображение с ${new URL(url).hostname}`,
            width: 0,
            height: 0,
          },
        });
      }
    }
    
    // Парсим background-image
    while ((match = backgroundImageRegex.exec(html)) !== null) {
      const imageUrl = match[1];
      if (imageUrl && imageUrl.startsWith('http') && !seenUrls.has(imageUrl)) {
        seenUrls.add(imageUrl);
        images.push({
          source: 'custom',
          sourceUrl: url,
          imageUrl: imageUrl,
          fileName: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`,
          keywords: JSON.stringify(keywords),
          metadata: {
            title: `Изображение с ${new URL(url).hostname}`,
            width: 0,
            height: 0,
          },
        });
      }
    }
    
    console.log(`✅ Найдено ${images.length} изображений на сайте ${url}`);
  } catch (error) {
    console.error(`❌ Ошибка при парсинге сайта ${url}:`, error.message);
  }
  
  return images;
}

/**
 * Скачивание и сохранение изображения
 */
async function downloadAndSaveImage(imageData) {
  try {
    const response = await fetch(imageData.imageUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const uploadsDir = path.join(__dirname, 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    
    const timestamp = Date.now();
    const randomId = Math.floor(Math.random() * 1000000000);
    const fileName = `${timestamp}-${randomId}-${imageData.fileName}`;
    const filePath = path.join(uploadsDir, fileName);
    
    await fs.writeFile(filePath, buffer);
    
    return {
      fileName,
      fileUrl: `/uploads/${fileName}`,
      filePath,
    };
  } catch (error) {
    console.error(`Ошибка при скачивании изображения ${imageData.imageUrl}:`, error.message);
    return null;
  }
}

/**
 * Сохранение в базу данных
 */
async function saveToDatabase(imageData, fileInfo) {
  if (!fileInfo) {
    // Сохраняем только ссылку, если не удалось скачать
    const insertQuery = USE_POSTGRES
      ? `INSERT INTO auto_collected_data (source, sourceUrl, imageUrl, keywords, "engineerStatus") 
         VALUES ($1, $2, $3, $4, 'pending') 
         RETURNING id`
      : `INSERT INTO auto_collected_data (source, sourceUrl, imageUrl, keywords, engineerStatus) 
         VALUES (?, ?, ?, ?, 'pending')`;
    
    const values = USE_POSTGRES
      ? [imageData.source, imageData.sourceUrl, imageData.imageUrl, imageData.keywords]
      : [imageData.source, imageData.sourceUrl, imageData.imageUrl, imageData.keywords];
    
    const result = await db.prepare(insertQuery).run(...values);
    return USE_POSTGRES ? result.rows[0].id : result.lastInsertRowid;
  }
  
  // Сохраняем с файлом
  const insertQuery = USE_POSTGRES
    ? `INSERT INTO auto_collected_data (source, sourceUrl, imageUrl, fileName, fileUrl, keywords, "engineerStatus") 
       VALUES ($1, $2, $3, $4, $5, $6, 'pending') 
       RETURNING id`
    : `INSERT INTO auto_collected_data (source, sourceUrl, imageUrl, fileName, fileUrl, keywords, engineerStatus) 
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`;
  
  const values = USE_POSTGRES
    ? [imageData.source, imageData.sourceUrl, imageData.imageUrl, fileInfo.fileName, fileInfo.fileUrl, imageData.keywords]
    : [imageData.source, imageData.sourceUrl, imageData.imageUrl, fileInfo.fileName, fileInfo.fileUrl, imageData.keywords];
  
  const result = await db.prepare(insertQuery).run(...values);
  return USE_POSTGRES ? result.rows[0].id : result.lastInsertRowid;
}

/**
 * Основная функция сбора данных
 */
export async function collectImagesFromInternet(options = {}) {
  const {
    maxImages = 50,
    sources = ['unsplash'],
    downloadImages = true,
    customKeywords = null,
    customWebsites = null, // Массив URL сайтов для парсинга
  } = options;
  
  await ensureTableExists();
  
  // Определяем ключевые слова для использования
  let keywordsToUse = SEARCH_KEYWORDS; // По умолчанию используем стандартные ключевые слова
  
  if (customKeywords && Array.isArray(customKeywords) && customKeywords.length > 0) {
    // Если переданы кастомные ключевые слова, используем их
    keywordsToUse = customKeywords;
    console.log(`📝 Используются кастомные ключевые слова: ${customKeywords.length} запросов`);
  } else {
    console.log(`📝 Используются стандартные ключевые слова: ${SEARCH_KEYWORDS.length} запросов`);
  }
  
  console.log('🚀 Начинаю сбор изображений из интернета...');
  console.log(`📊 Цель: ${maxImages} изображений`);
  
  const allImages = [];
  
  // Сбор с Unsplash
  if (sources.includes('unsplash') && DATA_SOURCES.unsplash.enabled) {
    console.log('📸 Собираю изображения с Unsplash...');
    const unsplashImages = await collectFromUnsplash(keywordsToUse, Math.min(10, maxImages));
    allImages.push(...unsplashImages);
    console.log(`✅ Собрано ${unsplashImages.length} изображений с Unsplash`);
  }
  
  // Сбор с Pexels (проще получить ключ)
  if (sources.includes('pexels') && DATA_SOURCES.pexels.enabled) {
    console.log('📸 Собираю изображения с Pexels...');
    // Пробуем несколько страниц для получения большего разнообразия
    const pagesToTry = [1, 2, 3];
    const perPage = 20;
    for (const page of pagesToTry) {
      const pexelsImages = await collectFromPexels(keywordsToUse, perPage, page);
      allImages.push(...pexelsImages);
      if (pexelsImages.length > 0) {
        console.log(`  Страница ${page}: собрано ${pexelsImages.length} изображений`);
      }
    }
    const totalPexels = allImages.filter(img => img.source === 'pexels').length;
    console.log(`✅ Всего собрано ${totalPexels} изображений с Pexels`);
  }
  
  // Сбор с Pixabay (проще получить ключ)
  if (sources.includes('pixabay') && DATA_SOURCES.pixabay.enabled) {
    console.log('📸 Собираю изображения с Pixabay...');
    // Пробуем несколько страниц для получения большего разнообразия
    const pagesToTry = [1, 2, 3];
    const perPage = 20;
    for (const page of pagesToTry) {
      const pixabayImages = await collectFromPixabay(keywordsToUse, perPage, page);
      allImages.push(...pixabayImages);
      if (pixabayImages.length > 0) {
        console.log(`  Страница ${page}: собрано ${pixabayImages.length} изображений`);
      }
    }
    const totalPixabay = allImages.filter(img => img.source === 'pixabay').length;
    console.log(`✅ Всего собрано ${totalPixabay} изображений с Pixabay`);
  }
  
  // Сбор с Flickr
  if (sources.includes('flickr') && DATA_SOURCES.flickr.enabled) {
    console.log('📸 Собираю изображения с Flickr...');
    const flickrImages = await collectFromFlickr(keywordsToUse, Math.min(10, maxImages));
    allImages.push(...flickrImages);
    console.log(`✅ Собрано ${flickrImages.length} изображений с Flickr`);
  }
  
  // Сбор с Яндекс.Картинок (парсинг HTML)
  if (sources.includes('yandex')) {
    console.log('📸 Собираю изображения с Яндекс.Картинок...');
    console.log('⚠️  Внимание: Используется парсинг HTML. Это может нарушать условия использования Яндекс.');
    try {
      const yandexImages = await collectFromYandex(keywordsToUse, Math.min(20, maxImages));
      allImages.push(...yandexImages);
      console.log(`✅ Собрано ${yandexImages.length} изображений с Яндекс.Картинок`);
    } catch (error) {
      console.warn(`⚠️  Ошибка при сборе с Яндекс.Картинок: ${error.message}`);
    }
  }
  
  // Сбор с Google Images (парсинг HTML)
  if (sources.includes('google')) {
    console.log('📸 Собираю изображения с Google Images...');
    console.log('⚠️  Внимание: Используется парсинг HTML. Это может нарушать условия использования Google.');
    try {
      const googleImages = await collectFromGoogleImages(keywordsToUse, Math.min(20, maxImages));
      allImages.push(...googleImages);
      console.log(`✅ Собрано ${googleImages.length} изображений с Google Images`);
    } catch (error) {
      console.warn(`⚠️  Ошибка при сборе с Google Images: ${error.message}`);
    }
  }
  
  // Парсинг с произвольных сайтов
  if (customWebsites && Array.isArray(customWebsites) && customWebsites.length > 0) {
    console.log('📸 Парсинг изображений с указанных сайтов...');
    for (const websiteUrl of customWebsites) {
      try {
        const customImages = await collectFromCustomWebsite(websiteUrl, keywordsToUse);
        allImages.push(...customImages);
        console.log(`✅ Собрано ${customImages.length} изображений с ${websiteUrl}`);
      } catch (error) {
        console.warn(`⚠️  Ошибка при парсинге ${websiteUrl}: ${error.message}`);
      }
      // Задержка между запросами к разным сайтам
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  // Если ни один источник не настроен и не собрано изображений, предлагаем альтернативы
  if (allImages.length === 0) {
    const hasYandexOrGoogle = sources.includes('yandex') || sources.includes('google');
    const errorMsg = hasYandexOrGoogle 
      ? 'Не удалось собрать изображения. Возможно, парсинг не работает или сайты изменили структуру. Попробуйте использовать источники с API ключами.'
      : 'Ни один источник не настроен. Проверьте API ключи в .env файле и перезапустите сервер.';
    console.log('\n⚠️  ' + errorMsg);
    console.log('📝 Доступные источники:');
    console.log('   1. Pexels (рекомендуется) - https://www.pexels.com/api/');
    console.log('   2. Pixabay - https://pixabay.com/api/docs/');
    console.log('   3. Flickr - https://www.flickr.com/services/api/');
    console.log('   4. Unsplash - https://unsplash.com/developers');
    console.log('   5. Яндекс.Картинки (парсинг, без API ключа) - https://yandex.ru/images/');
    console.log('   6. Google Images (парсинг, без API ключа) - https://www.google.com/imghp');
    console.log('\n💡 Добавьте API ключ в .env файл, например:');
    console.log('   PEXELS_API_KEY=ваш_ключ');
    throw new Error(errorMsg);
  }
  
  // Перемешиваем изображения для большего разнообразия
  const shuffledImages = allImages.sort(() => Math.random() - 0.5);
  
  // Ограничиваем общее количество
  const imagesToProcess = shuffledImages.slice(0, maxImages);
  
  console.log(`\n📊 Всего найдено изображений: ${allImages.length}, будет обработано: ${imagesToProcess.length}`);
  console.log(`💾 Сохраняю ${imagesToProcess.length} изображений в базу...`);
  
  let saved = 0;
  let skipped = 0;
  let errors = 0;
  
  for (let i = 0; i < imagesToProcess.length; i++) {
    const imageData = imagesToProcess[i];
    try {
      // Проверяем, нет ли уже такого изображения
      const checkQuery = USE_POSTGRES
        ? 'SELECT id FROM auto_collected_data WHERE imageUrl = $1'
        : 'SELECT id FROM auto_collected_data WHERE imageUrl = ?';
      const existing = USE_POSTGRES
        ? await db.prepare(checkQuery).get(imageData.imageUrl)
        : await db.prepare(checkQuery).get([imageData.imageUrl]);
      
      if (existing) {
        skipped++;
        if (i < 5 || skipped <= 5) {
          console.log(`  [${i + 1}/${imagesToProcess.length}] Пропущено (дубликат): ${imageData.imageUrl.substring(0, 60)}...`);
        }
        continue;
      }
      
      // Базовая проверка качества изображения через метаданные
      // Проверяем соотношение сторон (вертикальные/квадратные лучше для зданий)
      const metadata = imageData.metadata || {};
      const width = metadata.width || 0;
      const height = metadata.height || 0;
      
      if (width > 0 && height > 0) {
        const aspectRatio = width / height;
        
        // Слишком широкие изображения (панорамы) или слишком узкие (вертикальные полосы) пропускаем
        // Для зданий с уровня земли оптимально соотношение 0.5-2.0
        if (aspectRatio > 2.5 || aspectRatio < 0.4) {
          skipped++;
          if (i < 5 || skipped <= 5) {
            console.log(`  [${i + 1}/${imagesToProcess.length}] Пропущено (неподходящее соотношение сторон ${aspectRatio.toFixed(2)}): ${imageData.imageUrl.substring(0, 60)}...`);
          }
          continue;
        }
        
        // Слишком маленькие изображения пропускаем (минимум 400x300)
        if (width < 400 || height < 300) {
          skipped++;
          if (i < 5 || skipped <= 5) {
            console.log(`  [${i + 1}/${imagesToProcess.length}] Пропущено (слишком маленькое ${width}x${height}): ${imageData.imageUrl.substring(0, 60)}...`);
          }
          continue;
        }
      }
      
      // Скачиваем изображение (если нужно)
      let fileInfo = null;
      if (downloadImages) {
        fileInfo = await downloadAndSaveImage(imageData);
      }
      
      // Сохраняем в базу
      const id = await saveToDatabase(imageData, fileInfo);
      saved++;
      
      if (saved <= 5 || saved % 10 === 0) {
        console.log(`  [${i + 1}/${imagesToProcess.length}] ✅ Сохранено: ${imageData.source} - ${imageData.imageUrl.substring(0, 60)}...`);
      }
      
      // Небольшая задержка между сохранениями
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      errors++;
      console.error(`  [${i + 1}/${imagesToProcess.length}] ❌ Ошибка:`, error.message);
      skipped++;
    }
  }
  
  console.log(`\n✅ Готово! Сохранено: ${saved}, Пропущено: ${skipped} (дубликаты: ${skipped - errors}, ошибки: ${errors})`);
  
  // Получаем общую статистику
  const finalStats = await getCollectionStats();
  console.log(`📊 Всего в базе: ${finalStats.total} изображений (pending: ${finalStats.pending}, approved: ${finalStats.approved}, rejected: ${finalStats.rejected})`);
  
  return {
    total: imagesToProcess.length,
    saved,
    skipped,
  };
}

/**
 * Получить статистику собранных данных
 */
export async function getCollectionStats() {
  await ensureTableExists();
  
  const statsQuery = USE_POSTGRES
    ? `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN "engineerStatus" = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN "engineerStatus" = 'approved' THEN 1 END) as approved,
        COUNT(CASE WHEN "engineerStatus" = 'rejected' THEN 1 END) as rejected,
        COUNT(CASE WHEN autoAnalyzed = TRUE THEN 1 END) as analyzed
      FROM auto_collected_data
    `
    : `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN engineerStatus = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN engineerStatus = 'approved' THEN 1 END) as approved,
        COUNT(CASE WHEN engineerStatus = 'rejected' THEN 1 END) as rejected,
        COUNT(CASE WHEN autoAnalyzed = 1 THEN 1 END) as analyzed
      FROM auto_collected_data
    `;
  
  const stats = await db.prepare(statsQuery).get();
  return stats;
}

// Если запускается напрямую
if (import.meta.url === `file://${process.argv[1]}`) {
  collectImagesFromInternet({ maxImages: 20, downloadImages: true })
    .then(result => {
      console.log('\n📊 Результат:', result);
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Ошибка:', error);
      process.exit(1);
    });
}
