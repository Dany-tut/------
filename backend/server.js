import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import db, { USE_POSTGRES } from './db.js';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// Middleware
app.use(cors());
app.use(express.json());
// Статические файлы для загрузок
// На serverless используем /tmp, локально - обычную директорию
const staticUploadsDir = process.env.VERCEL 
  ? '/tmp/uploads' 
  : path.join(__dirname, 'uploads');
if (fs.existsSync(staticUploadsDir) || !process.env.VERCEL) {
  app.use('/api/uploads', express.static(staticUploadsDir));
}

// Создание директории для загрузок
// На serverless (Vercel) используем /tmp, локально - обычную директорию
const uploadsDir = process.env.VERCEL 
  ? '/tmp/uploads' 
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch (error) {
    // Игнорируем ошибки создания директории на serverless
    console.warn('Could not create uploads directory:', error.message);
  }
}

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.dwg', '.pdf', '.jpg', '.jpeg', '.png', '.zip'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Неподдерживаемый тип файла'));
    }
  },
});

// Инициализация базы данных
// Создание таблиц
const initDatabase = async () => {
  if (USE_POSTGRES) {
    // PostgreSQL синтаксис
    await db.exec(`
      CREATE TABLE IF NOT EXISTS directions (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        "previewMedia" TEXT
      );

      CREATE TABLE IF NOT EXISTS functions (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        "shortDescription" TEXT,
        "fullDescription" TEXT,
        category VARCHAR(50) NOT NULL,
        tags TEXT,
        "priceRub" INTEGER NOT NULL,
        "previewMedia" TEXT,
        "isActive" INTEGER DEFAULT 1,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR(255) PRIMARY KEY,
        token VARCHAR(255) UNIQUE NOT NULL,
        status VARCHAR(50) DEFAULT 'draft',
        "clientName" TEXT,
        company TEXT,
        city TEXT,
        phone TEXT,
        email TEXT,
        "directionId" TEXT,
        "projectTitle" TEXT,
        "mainRequestText" TEXT,
        "selectedFunctions" TEXT,
        pricing TEXT,
        attachments TEXT,
        "costCalculation" TEXT,
        "calculatorParams" TEXT,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } else {
    // SQLite синтаксис
    db.exec(`
      CREATE TABLE IF NOT EXISTS directions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        previewMedia TEXT
      );

      CREATE TABLE IF NOT EXISTS functions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        shortDescription TEXT,
        fullDescription TEXT,
        category TEXT NOT NULL,
        tags TEXT,
        priceRub INTEGER NOT NULL,
        previewMedia TEXT,
        isActive INTEGER DEFAULT 1,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        token TEXT UNIQUE NOT NULL,
        status TEXT DEFAULT 'draft',
        clientName TEXT,
        company TEXT,
        city TEXT,
        phone TEXT,
        email TEXT,
        directionId TEXT,
        projectTitle TEXT,
        mainRequestText TEXT,
        selectedFunctions TEXT,
        pricing TEXT,
        attachments TEXT,
        costCalculation TEXT,
        calculatorParams TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
};

// Инициализация БД (ленивая загрузка)
let dbInitialized = false;
let seedDataInitialized = false;
const ensureDbInitialized = async () => {
  if (!dbInitialized) {
    try {
      console.log('🔄 Initializing database...');
      await initDatabase();
      dbInitialized = true;
      console.log('✅ Database initialized');
    } catch (error) {
      console.error('❌ Database initialization error:', error);
      throw error;
    }
  }
  // Заполняем seed данные один раз после инициализации БД
  if (!seedDataInitialized) {
    try {
      console.log('🔄 Seeding data...');
      await seedDirections();
      await seedFunctions();
      await seedProjects();
      seedDataInitialized = true;
      console.log('✅ Seed data initialized');
    } catch (error) {
      console.error('❌ Seed data initialization error:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      // Не бросаем ошибку, чтобы не блокировать работу приложения
    }
  }
};

// Миграция: добавление previewMedia если колонка не существует (только для SQLite)
// Для PostgreSQL колонка уже создается в initDatabase
if (!USE_POSTGRES) {
  try {
    const tableInfo = db.prepare('PRAGMA table_info(directions)').all();
    const hasPreviewMedia = tableInfo.some(col => col.name === 'previewMedia');
    if (!hasPreviewMedia) {
      db.exec('ALTER TABLE directions ADD COLUMN previewMedia TEXT');
    }
  } catch (e) {
    // Игнорируем ошибки миграции
  }
}

// Seed данные для направлений
const seedDirections = async () => {
  try {
    console.log('🔄 Seeding directions...');
    const directions = [
      { id: '1', title: 'Интерактивные макеты', description: 'Интерактивные 3D-макеты для презентации и продажи недвижимости с возможностью навигации и кастомизации.', previewMedia: '/interactive-mockups.png' },
      { id: '2', title: 'Web-платформы (web-макеты)', description: 'Веб-платформы для демонстрации проектов с интерактивными элементами и интеграцией с CRM-системами.', previewMedia: '/web-platforms.png' },
      { id: '3', title: 'Цифровые консультанты', description: 'Мы разрабатываем 3D модели людей или вымышленных персонажей, которые могут отображаться на экранах и взаимодействовать с клиентами автономно при помощи ИИ или под управлением оператора.', previewMedia: '/digital-consultants.png' },
      { id: '4', title: 'Иммерсивные 3D-туры', description: 'Полноценные виртуальные туры с возможностью перемещения по пространству и интерактивными элементами.', previewMedia: '/immersive-tours.png' },
      { id: '5', title: 'Фотореалистичные рендеры', description: 'Высококачественные 3D-рендеры интерьеров и экстерьеров с фотореалистичной графикой.', previewMedia: '/photorealistic-renders.png' },
      { id: '6', title: 'Цифровые двойники городов', description: 'Масштабные проекты цифровых двойников городских пространств для планирования и визуализации.', previewMedia: '/city-digital-twin.png' },
    ];

    // Обновляем существующие записи или вставляем новые
    if (USE_POSTGRES) {
      // PostgreSQL синтаксис (используем ? для универсальности, адаптер конвертирует в $1, $2, ...)
      const sql = `
        INSERT INTO directions (id, title, description, "previewMedia") 
        VALUES (?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET 
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          "previewMedia" = EXCLUDED."previewMedia"
      `;
      console.log('📝 Using PostgreSQL syntax for directions');
      const stmt = db.prepare(sql);
      for (const dir of directions) {
        try {
          await stmt.run(dir.id, dir.title, dir.description, dir.previewMedia || null);
          console.log(`✅ Inserted direction: ${dir.title}`);
        } catch (err) {
          console.error(`❌ Error inserting direction ${dir.id}:`, err.message);
          throw err;
        }
      }
    } else {
      // SQLite синтаксис
      console.log('📝 Using SQLite syntax for directions');
      const stmt = db.prepare('INSERT OR REPLACE INTO directions (id, title, description, previewMedia) VALUES (?, ?, ?, ?)');
      directions.forEach((dir) => {
        stmt.run(dir.id, dir.title, dir.description, dir.previewMedia || null);
        console.log(`✅ Inserted direction: ${dir.title}`);
      });
    }
    console.log(`✅ Seed directions completed: ${directions.length} directions`);
  } catch (error) {
    console.error('❌ Error seeding directions:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    throw error;
  }
};

// Seed данные для функций
const seedFunctions = async () => {
  try {
    console.log('🔄 Seeding functions...');
    const functions = [
    // Базовый функционал (9 функций)
    { id: 'f1', title: 'Сезоны погоды', shortDescription: 'Смена времен года в визуализации', fullDescription: 'Реалистичная смена времен года в 3D-визуализации с анимацией погодных условий, изменениями освещения и растительности.', category: 'base', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 150000, isActive: 1 },
    { id: 'f2', title: 'Смена времени суток', shortDescription: 'Реалистичная смена дня и ночи', fullDescription: 'Динамическая смена времени суток с реалистичным освещением, тенями и атмосферными эффектами.', category: 'base', tags: JSON.stringify(['presentation', 'show']), priceRub: 120000, isActive: 1 },
    { id: 'f10', title: 'Навигация по объекту', shortDescription: 'Свободное перемещение по 3D-модели', fullDescription: 'Интуитивная система навигации с возможностью свободного перемещения по объекту, масштабирования и изменения угла обзора.', category: 'base', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 180000, isActive: 1 },
    { id: 'f11', title: 'Базовые материалы и текстуры', shortDescription: 'Стандартный набор материалов', fullDescription: 'Базовый набор высококачественных материалов и текстур для отделки: полы, стены, потолки, окна.', category: 'base', tags: JSON.stringify(['presentation']), priceRub: 100000, isActive: 1 },
    { id: 'f24', title: 'Базовое освещение', shortDescription: 'Стандартные источники света', fullDescription: 'Базовый набор источников освещения: люстры, бра, точечные светильники с реалистичными эффектами.', category: 'base', tags: JSON.stringify(['presentation', 'show']), priceRub: 110000, isActive: 1 },
    { id: 'f25', title: 'Базовые мебельные модели', shortDescription: 'Стандартный набор мебели', fullDescription: 'Базовый набор 3D моделей мебели: диваны, столы, стулья, шкафы для заполнения интерьеров.', category: 'base', tags: JSON.stringify(['presentation']), priceRub: 130000, isActive: 1 },
    { id: 'f34', title: 'Базовые эффекты частиц', shortDescription: 'Атмосферные эффекты', fullDescription: 'Базовые эффекты частиц: пыль, туман, дождь, снег для создания атмосферы в визуализации.', category: 'base', tags: JSON.stringify(['presentation', 'show']), priceRub: 140000, isActive: 1 },
    { id: 'f35', title: 'Базовые звуки окружения', shortDescription: 'Фоновые звуки', fullDescription: 'Базовый набор фоновых звуков: шум города, пение птиц, звуки природы для погружения.', category: 'base', tags: JSON.stringify(['presentation', 'show']), priceRub: 90000, isActive: 1 },
    // Интерфейс (9 функций)
    { id: 'f3', title: 'Кастомизация интерфейса', shortDescription: 'Настройка интерфейса под бренд клиента', fullDescription: 'Полная кастомизация пользовательского интерфейса под корпоративный стиль клиента: цвета, логотипы, шрифты, элементы управления.', category: 'interface', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 200000, isActive: 1 },
    { id: 'f4', title: 'Индивидуальный дизайн лаунчера', shortDescription: 'Уникальный дизайн стартового экрана', fullDescription: 'Разработка уникального дизайна стартового экрана приложения с брендингом и анимацией загрузки.', category: 'interface', tags: JSON.stringify(['presentation', 'sale']), priceRub: 180000, isActive: 1 },
    { id: 'f12', title: 'Многоязычный интерфейс', shortDescription: 'Поддержка нескольких языков', fullDescription: 'Интерфейс с поддержкой нескольких языков и автоматическим переключением в зависимости от региона пользователя.', category: 'interface', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 160000, isActive: 1 },
    { id: 'f13', title: 'Адаптивный дизайн', shortDescription: 'Оптимизация для всех устройств', fullDescription: 'Адаптивный интерфейс, оптимизированный для работы на десктопе, планшете и мобильных устройствах.', category: 'interface', tags: JSON.stringify(['presentation', 'sale']), priceRub: 190000, isActive: 1 },
    { id: 'f26', title: 'Темная и светлая темы', shortDescription: 'Переключение между темами', fullDescription: 'Реализация темной и светлой темы интерфейса с автоматическим переключением и сохранением предпочтений пользователя.', category: 'interface', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 140000, isActive: 1 },
    { id: 'f27', title: 'Анимации и переходы', shortDescription: 'Плавные анимации интерфейса', fullDescription: 'Реализация плавных анимаций переходов между экранами, появления элементов и интерактивных эффектов.', category: 'interface', tags: JSON.stringify(['presentation', 'show']), priceRub: 170000, isActive: 1 },
    { id: 'f36', title: 'Голосовое управление', shortDescription: 'Управление голосовыми командами', fullDescription: 'Интеграция голосового управления для навигации и взаимодействия с интерфейсом.', category: 'interface', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 210000, isActive: 1 },
    { id: 'f37', title: 'Жесты и свайпы', shortDescription: 'Интуитивные жесты управления', fullDescription: 'Реализация жестов и свайпов для удобной навигации на мобильных устройствах и планшетах.', category: 'interface', tags: JSON.stringify(['presentation', 'show']), priceRub: 150000, isActive: 1 },
    // Интерьеры (9 функций)
    { id: 'f5', title: 'Дизайн квартир', shortDescription: '3D дизайн интерьеров квартир', fullDescription: 'Детальная проработка интерьеров квартир с мебелью, декором, освещением и текстурами высокого качества.', category: 'interiors', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 250000, isActive: 1 },
    { id: 'f6', title: 'Фотореалистичный вид из окна', shortDescription: 'Реалистичные виды из окон квартир', fullDescription: 'Создание фотореалистичных видов из окон с учетом расположения здания, времени суток и окружения.', category: 'interiors', tags: JSON.stringify(['presentation', 'sale']), priceRub: 300000, isActive: 1 },
    { id: 'f14', title: 'Дизайн кухонь', shortDescription: 'Детальная проработка кухонных пространств', fullDescription: 'Профессиональный дизайн кухонь с мебелью, техникой, освещением и аксессуарами премиум-класса.', category: 'interiors', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 280000, isActive: 1 },
    { id: 'f15', title: 'Дизайн ванных комнат', shortDescription: 'Стильные решения для ванных', fullDescription: 'Современные дизайны ванных комнат с сантехникой, плиткой, освещением и аксессуарами.', category: 'interiors', tags: JSON.stringify(['presentation', 'sale']), priceRub: 240000, isActive: 1 },
    { id: 'f28', title: 'Дизайн спален', shortDescription: 'Уютные спальные пространства', fullDescription: 'Профессиональный дизайн спален с кроватями, гардеробными, туалетными столиками и аксессуарами.', category: 'interiors', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 270000, isActive: 1 },
    { id: 'f29', title: 'Дизайн гостиных', shortDescription: 'Стильные гостиные пространства', fullDescription: 'Современные дизайны гостиных с зонами отдыха, развлечений и общения, мебелью премиум-класса.', category: 'interiors', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 290000, isActive: 1 },
    { id: 'f38', title: 'Дизайн прихожих', shortDescription: 'Функциональные входные зоны', fullDescription: 'Профессиональный дизайн прихожих с гардеробными, зеркалами и системами хранения.', category: 'interiors', tags: JSON.stringify(['presentation', 'show']), priceRub: 220000, isActive: 1 },
    { id: 'f39', title: 'Дизайн балконов и лоджий', shortDescription: 'Уютные открытые пространства', fullDescription: 'Стильные решения для балконов и лоджий: зоны отдыха, озеленение, мебель для открытых пространств.', category: 'interiors', tags: JSON.stringify(['presentation', 'sale']), priceRub: 200000, isActive: 1 },
    // Оборудование (9 функций)
    { id: 'f7', title: 'Интерактивные элементы управления', shortDescription: 'Управление освещением, климатом и техникой', fullDescription: 'Интерактивные элементы для управления умным домом: освещение, климат-контроль, бытовая техника.', category: 'equipment', tags: JSON.stringify(['show', 'sale']), priceRub: 220000, isActive: 1 },
    { id: 'f17', title: 'Умная бытовая техника', shortDescription: '3D модели премиум техники', fullDescription: 'Детализированные 3D модели умной бытовой техники: холодильники, стиральные машины, духовые шкафы, посудомойки.', category: 'equipment', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 260000, isActive: 1 },
    { id: 'f18', title: 'Системы безопасности', shortDescription: 'Охранные системы и видеонаблюдение', fullDescription: 'Интерактивные модели систем безопасности: видеокамеры, датчики движения, домофоны, системы контроля доступа.', category: 'equipment', tags: JSON.stringify(['show', 'sale']), priceRub: 200000, isActive: 1 },
    { id: 'f19', title: 'Медиа-системы и развлечения', shortDescription: 'Аудио и видео системы', fullDescription: 'Интеграция медиа-систем: телевизоры, акустические системы, проекторы, игровые консоли в интерьер.', category: 'equipment', tags: JSON.stringify(['presentation', 'show']), priceRub: 180000, isActive: 1 },
    { id: 'f30', title: 'Системы кондиционирования', shortDescription: 'Климат-контроль и вентиляция', fullDescription: 'Интерактивные модели систем кондиционирования, вентиляции и отопления с возможностью управления.', category: 'equipment', tags: JSON.stringify(['show', 'sale']), priceRub: 210000, isActive: 1 },
    { id: 'f31', title: 'Умное освещение', shortDescription: 'Управляемые световые системы', fullDescription: 'Интеллектуальные системы освещения с возможностью управления яркостью, цветом и сценариями.', category: 'equipment', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 230000, isActive: 1 },
    { id: 'f40', title: 'Системы видеонаблюдения', shortDescription: 'Камеры и мониторинг', fullDescription: 'Интерактивные модели систем видеонаблюдения с возможностью просмотра в реальном времени.', category: 'equipment', tags: JSON.stringify(['show', 'sale']), priceRub: 190000, isActive: 1 },
    { id: 'f41', title: 'Умные розетки и выключатели', shortDescription: 'Интеллектуальное управление', fullDescription: '3D модели умных розеток и выключателей с возможностью управления через приложение.', category: 'equipment', tags: JSON.stringify(['presentation', 'show']), priceRub: 170000, isActive: 1 },
    // Допы (9 функций)
    { id: 'f8', title: 'Виртуальный тур с гидом', shortDescription: 'Автоматизированный тур с голосовым сопровождением', fullDescription: 'Виртуальный тур по объекту с автоматическим голосовым гидом и подсказками по навигации.', category: 'addons', tags: JSON.stringify(['presentation', 'show']), priceRub: 150000, isActive: 1 },
    { id: 'f9', title: 'Интеграция с CRM', shortDescription: 'Синхронизация данных с CRM-системой', fullDescription: 'Интеграция платформы с CRM-системой для автоматической передачи данных о клиентах и сделках.', category: 'addons', tags: JSON.stringify(['sale']), priceRub: 350000, isActive: 1 },
    { id: 'f20', title: 'AR/VR режим просмотра', shortDescription: 'Просмотр в дополненной и виртуальной реальности', fullDescription: 'Возможность просмотра объектов в режиме дополненной и виртуальной реальности для полного погружения.', category: 'addons', tags: JSON.stringify(['presentation', 'show', 'sale']), priceRub: 400000, isActive: 1 },
    { id: 'f21', title: 'Виртуальный шоурум', shortDescription: 'Интерактивная выставочная площадка', fullDescription: 'Создание виртуального шоурума с возможностью размещения нескольких объектов и навигации между ними.', category: 'addons', tags: JSON.stringify(['presentation', 'show']), priceRub: 380000, isActive: 1 },
    { id: 'f32', title: '3D-печать моделей', shortDescription: 'Печать физических макетов', fullDescription: 'Возможность экспорта 3D-моделей для печати физических макетов объектов на 3D-принтере.', category: 'addons', tags: JSON.stringify(['presentation', 'sale']), priceRub: 320000, isActive: 1 },
    { id: 'f33', title: 'Интеграция с соцсетями', shortDescription: 'Шаринг в социальных сетях', fullDescription: 'Интеграция с социальными сетями для быстрого шаринга скриншотов и видео визуализаций.', category: 'addons', tags: JSON.stringify(['presentation', 'show']), priceRub: 180000, isActive: 1 },
    { id: 'f42', title: 'Виртуальный шоппинг', shortDescription: 'Покупка мебели прямо из визуализации', fullDescription: 'Возможность покупки мебели и аксессуаров прямо из 3D-визуализации с переходом в интернет-магазин.', category: 'addons', tags: JSON.stringify(['sale']), priceRub: 300000, isActive: 1 },
    { id: 'f43', title: 'Запись и экспорт видео', shortDescription: 'Создание видео-туров', fullDescription: 'Функция записи и экспорта видео-туров по объекту в высоком качестве для презентаций.', category: 'addons', tags: JSON.stringify(['presentation', 'show']), priceRub: 220000, isActive: 1 },
  ];

    if (USE_POSTGRES) {
      // PostgreSQL синтаксис (используем ? для универсальности, адаптер конвертирует в $1, $2, ...)
      console.log('📝 Using PostgreSQL syntax for functions');
      const sql = `
        INSERT INTO functions 
        (id, title, "shortDescription", "fullDescription", category, tags, "priceRub", "isActive") 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET 
          title = EXCLUDED.title,
          "shortDescription" = EXCLUDED."shortDescription",
          "fullDescription" = EXCLUDED."fullDescription",
          category = EXCLUDED.category,
          tags = EXCLUDED.tags,
          "priceRub" = EXCLUDED."priceRub",
          "isActive" = EXCLUDED."isActive"
      `;
      const stmt = db.prepare(sql);
      for (const func of functions) {
        try {
          await stmt.run(
            func.id,
            func.title,
            func.shortDescription,
            func.fullDescription,
            func.category,
            func.tags,
            func.priceRub,
            func.isActive
          );
          console.log(`✅ Inserted function: ${func.title}`);
        } catch (err) {
          console.error(`❌ Error inserting function ${func.id}:`, err.message);
          throw err;
        }
      }
    } else {
      // SQLite синтаксис
      console.log('📝 Using SQLite syntax for functions');
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO functions 
        (id, title, shortDescription, fullDescription, category, tags, priceRub, isActive) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      functions.forEach((func) => {
        stmt.run(
          func.id,
          func.title,
          func.shortDescription,
          func.fullDescription,
          func.category,
          func.tags,
          func.priceRub,
          func.isActive
        );
        console.log(`✅ Inserted function: ${func.title}`);
      });
    }
    console.log(`✅ Seed functions completed: ${functions.length} functions`);
  } catch (error) {
    console.error('❌ Error seeding functions:', error);
    throw error;
  }
};

// Seed данные для проектов (тестовые проекты для демо)
const seedProjects = async () => {
  try {
    console.log('🔄 Seeding projects...');
    const now = new Date().toISOString();
    
    const projects = [
      {
        id: uuidv4(),
        token: 'demo-project-1',
        status: 'draft',
        clientName: 'Иван Петров',
        company: 'ООО "СтройИнвест"',
        city: 'Москва',
        phone: '+7 (999) 123-45-67',
        email: 'ivan@stroinvest.ru',
        directionId: '1',
        projectTitle: 'Жилой комплекс "Солнечный"',
        mainRequestText: 'Необходимо создать интерактивный 3D-макет жилого комплекса для презентации инвесторам. Требуется реалистичная визуализация с возможностью навигации по территории.',
        selectedFunctions: JSON.stringify([
          { id: 'f1', qty: 1 },
          { id: 'f2', qty: 1 },
          { id: 'f10', qty: 1 },
          { id: 'f5', qty: 3 },
        ]),
        pricing: JSON.stringify({
          basePrice: 5000000,
          discount: 0,
          finalPrice: 5000000,
        }),
        attachments: JSON.stringify({
          files: [],
          links: ['https://example.com/plans.pdf'],
        }),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: uuidv4(),
        token: 'demo-project-2',
        status: 'quote',
        clientName: 'Мария Сидорова',
        company: 'АО "ГородСтрой"',
        city: 'Санкт-Петербург',
        phone: '+7 (812) 234-56-78',
        email: 'maria@gorodstroy.ru',
        directionId: '2',
        projectTitle: 'Web-платформа для продажи квартир',
        mainRequestText: 'Разработка веб-платформы с интерактивными 3D-турами по квартирам. Интеграция с CRM-системой обязательна.',
        selectedFunctions: JSON.stringify([
          { id: 'f3', qty: 1 },
          { id: 'f9', qty: 1 },
          { id: 'f12', qty: 1 },
          { id: 'f20', qty: 1 },
        ]),
        pricing: JSON.stringify({
          basePrice: 8000000,
          discount: 500000,
          finalPrice: 7500000,
        }),
        attachments: JSON.stringify({
          files: [],
          links: ['https://example.com/requirements.docx'],
        }),
        costCalculation: JSON.stringify({
          productCost: 6000000,
          overheadPercent: 20,
          overheadAmount: 1200000,
          profitPercent: 30,
          profitAmount: 2160000,
          finalPrice: 9360000,
          marginPercent: 23.08,
        }),
        calculatorParams: JSON.stringify({
          baseCost: 5000000,
          buildingCount: 3,
          courtyardComplexity: 'Средне',
          environmentComplexity: 'Сложно',
          facadeComplexity: 'Средне',
          territoryArea: 15,
          projectDuration: 180,
        }),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: uuidv4(),
        token: 'demo-project-3',
        status: 'in_work',
        clientName: 'Алексей Козлов',
        company: 'ИП Козлов',
        city: 'Екатеринбург',
        phone: '+7 (343) 345-67-89',
        email: 'alexey@example.com',
        directionId: '5',
        projectTitle: 'Фотореалистичные рендеры коттеджного поселка',
        mainRequestText: 'Создание фотореалистичных 3D-рендеров для рекламных материалов. Требуется высокое качество и детализация.',
        selectedFunctions: JSON.stringify([
          { id: 'f6', qty: 1 },
          { id: 'f11', qty: 1 },
          { id: 'f25', qty: 1 },
        ]),
        pricing: JSON.stringify({
          basePrice: 3000000,
          discount: 0,
          finalPrice: 3000000,
        }),
        attachments: JSON.stringify({
          files: [],
          links: [],
        }),
        createdAt: now,
        updatedAt: now,
      },
    ];

    if (USE_POSTGRES) {
      console.log('📝 Using PostgreSQL syntax for projects');
      const sql = `
        INSERT INTO projects 
        (id, token, status, "clientName", company, city, phone, email, "directionId", "projectTitle", "mainRequestText", "selectedFunctions", pricing, attachments, "costCalculation", "calculatorParams", "createdAt", "updatedAt")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (token) DO UPDATE SET
          status = EXCLUDED.status,
          "clientName" = EXCLUDED."clientName",
          company = EXCLUDED.company,
          city = EXCLUDED.city,
          phone = EXCLUDED.phone,
          email = EXCLUDED.email,
          "directionId" = EXCLUDED."directionId",
          "projectTitle" = EXCLUDED."projectTitle",
          "mainRequestText" = EXCLUDED."mainRequestText",
          "selectedFunctions" = EXCLUDED."selectedFunctions",
          pricing = EXCLUDED.pricing,
          attachments = EXCLUDED.attachments,
          "costCalculation" = EXCLUDED."costCalculation",
          "calculatorParams" = EXCLUDED."calculatorParams",
          "updatedAt" = EXCLUDED."updatedAt"
      `;
      const stmt = db.prepare(sql);
      for (const project of projects) {
        try {
          await stmt.run(
            project.id,
            project.token,
            project.status,
            project.clientName,
            project.company,
            project.city,
            project.phone,
            project.email,
            project.directionId,
            project.projectTitle,
            project.mainRequestText,
            project.selectedFunctions,
            project.pricing,
            project.attachments,
            project.costCalculation || null,
            project.calculatorParams || null,
            project.createdAt,
            project.updatedAt
          );
          console.log(`✅ Inserted project: ${project.projectTitle}`);
        } catch (err) {
          console.error(`❌ Error inserting project ${project.token}:`, err.message);
          throw err;
        }
      }
    } else {
      console.log('📝 Using SQLite syntax for projects');
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO projects 
        (id, token, status, clientName, company, city, phone, email, directionId, projectTitle, mainRequestText, selectedFunctions, pricing, attachments, costCalculation, calculatorParams, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      projects.forEach((project) => {
        stmt.run(
          project.id,
          project.token,
          project.status,
          project.clientName,
          project.company,
          project.city,
          project.phone,
          project.email,
          project.directionId,
          project.projectTitle,
          project.mainRequestText,
          project.selectedFunctions,
          project.pricing,
          project.attachments,
          project.costCalculation || null,
          project.calculatorParams || null,
          project.createdAt,
          project.updatedAt
        );
        console.log(`✅ Inserted project: ${project.projectTitle}`);
      });
    }
    console.log(`✅ Seed projects completed: ${projects.length} projects`);
  } catch (error) {
    console.error('❌ Error seeding projects:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    throw error;
  }
};

// Инициализация seed данных (вызывается при первом запросе через ensureDbInitialized)
// Не вызываем здесь, так как БД может быть еще не инициализирована
// Вместо этого вызываем seed при первом запросе к админке или через отдельный endpoint

// Middleware для проверки авторизации админа
// ВРЕМЕННО ОТКЛЮЧЕНО ДЛЯ ДЕМО - ВСЕГДА ПРОПУСКАЕТ ЗАПРОСЫ
const authenticateAdmin = (req, res, next) => {
  // ВРЕМЕННО: для демо-теста пропускаем все запросы без проверки
  console.log('⚠️ DEMO MODE: Admin authentication bypassed');
  next();
  
  // Оригинальный код (закомментирован для демо):
  // const token = req.headers.authorization?.replace('Bearer ', '');
  // if (!token) {
  //   return res.status(401).json({ error: 'Не авторизован' });
  // }
  // try {
  //   jwt.verify(token, JWT_SECRET);
  //   next();
  // } catch (error) {
  //   res.status(401).json({ error: 'Неверный токен' });
  // }
};

// API Routes

// Направления
app.get('/api/directions', async (req, res) => {
  try {
    await ensureDbInitialized();
    const directions = await db.prepare('SELECT * FROM directions').all();
    res.json(directions || []);
  } catch (error) {
    console.error('Error fetching directions:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Функции
app.get('/api/functions', async (req, res) => {
  try {
    await ensureDbInitialized();
    const { category, tag, isActive } = req.query;
    let query = 'SELECT * FROM functions WHERE 1=1';
    const params = [];

    if (isActive !== undefined) {
      query += USE_POSTGRES ? ' AND "isActive" = $1' : ' AND isActive = ?';
      params.push(isActive === 'true' ? 1 : 0);
    }

    if (category) {
      query += USE_POSTGRES ? ` AND category = $${params.length + 1}` : ' AND category = ?';
      params.push(category);
    }

    const functions = await db.prepare(query).all(...params);
    const result = (functions || []).map((func) => ({
      ...func,
      tags: JSON.parse(func.tags || '[]'),
      isActive: func.isActive === 1 || func.isActive === true,
    }));

    // Фильтрация по тегу на стороне сервера (можно оптимизировать)
    if (tag) {
      const filtered = result.filter((func) => func.tags.includes(tag));
      return res.json(filtered);
    }

    res.json(result);
  } catch (error) {
    console.error('Error fetching functions:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Проекты
app.get('/api/projects/:token', async (req, res) => {
  try {
    await ensureDbInitialized();
    const { token } = req.params;
    const query = USE_POSTGRES 
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    const project = await db.prepare(query).get(token);
    if (!project) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    const result = {
      ...project,
      selectedFunctions: JSON.parse(project.selectedFunctions || '[]'),
      pricing: JSON.parse(project.pricing || '{}'),
      attachments: JSON.parse(project.attachments || '{"files":[],"links":[]}'),
      costCalculation: project.costCalculation ? JSON.parse(project.costCalculation) : undefined,
      calculatorParams: project.calculatorParams ? JSON.parse(project.calculatorParams) : undefined,
    };
    res.json(result);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

app.post('/api/projects', (req, res) => {
  const { token, ...projectData } = req.body;
  const id = uuidv4();
  const now = new Date().toISOString();

  const project = {
    id,
    token: token || uuidv4(),
    ...projectData,
    selectedFunctions: JSON.stringify(projectData.selectedFunctions || []),
    pricing: JSON.stringify(projectData.pricing || {}),
    attachments: JSON.stringify(projectData.attachments || { files: [], links: [] }),
    createdAt: now,
    updatedAt: now,
  };

  db.prepare(`
    INSERT INTO projects 
    (id, token, status, clientName, company, city, phone, email, directionId, projectTitle, mainRequestText, selectedFunctions, pricing, attachments, costCalculation, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    project.id,
    project.token,
    project.status || 'draft',
    project.clientName || '',
    project.company || '',
    project.city || '',
    project.phone || '',
    project.email || '',
    project.directionId || '',
    project.projectTitle || '',
    project.mainRequestText || '',
    project.selectedFunctions,
    project.pricing,
    project.attachments,
    projectData.costCalculation ? JSON.stringify(projectData.costCalculation) : null,
    project.createdAt,
    project.updatedAt
  );

  res.json({ id: project.id, token: project.token });
});

app.put('/api/projects/:token', (req, res) => {
  const { token } = req.params;
  const { ...projectData } = req.body;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE projects SET
    status = ?,
    clientName = ?,
    company = ?,
    city = ?,
    phone = ?,
    email = ?,
    directionId = ?,
    projectTitle = ?,
    mainRequestText = ?,
    selectedFunctions = ?,
    pricing = ?,
    attachments = ?,
    costCalculation = ?,
    updatedAt = ?
    WHERE token = ?
  `).run(
    projectData.status || 'draft',
    projectData.clientName || '',
    projectData.company || '',
    projectData.city || '',
    projectData.phone || '',
    projectData.email || '',
    projectData.directionId || '',
    projectData.projectTitle || '',
    projectData.mainRequestText || '',
    JSON.stringify(projectData.selectedFunctions || []),
    JSON.stringify(projectData.pricing || {}),
    JSON.stringify(projectData.attachments || { files: [], links: [] }),
    projectData.costCalculation ? JSON.stringify(projectData.costCalculation) : null,
    now,
    token
  );

  const updated = db.prepare('SELECT * FROM projects WHERE token = ?').get(token);
  const result = {
    ...updated,
    selectedFunctions: JSON.parse(updated.selectedFunctions || '[]'),
    pricing: JSON.parse(updated.pricing || '{}'),
    attachments: JSON.parse(updated.attachments || '{"files":[],"links":[]}'),
    costCalculation: updated.costCalculation ? JSON.parse(updated.costCalculation) : undefined,
    calculatorParams: updated.calculatorParams ? JSON.parse(updated.calculatorParams) : undefined,
  };
  res.json(result);
});

app.post('/api/projects/:token/send', (req, res) => {
  const { token } = req.params;
  const projectData = req.body;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE projects SET
    status = 'sent',
    clientName = ?,
    company = ?,
    city = ?,
    phone = ?,
    email = ?,
    directionId = ?,
    projectTitle = ?,
    mainRequestText = ?,
    selectedFunctions = ?,
    pricing = ?,
    attachments = ?,
    updatedAt = ?
    WHERE token = ?
  `).run(
    projectData.clientName || '',
    projectData.company || '',
    projectData.city || '',
    projectData.phone || '',
    projectData.email || '',
    projectData.directionId || '',
    projectData.projectTitle || '',
    projectData.mainRequestText || '',
    JSON.stringify(projectData.selectedFunctions || []),
    JSON.stringify(projectData.pricing || {}),
    JSON.stringify(projectData.attachments || { files: [], links: [] }),
    now,
    token
  );

  const updated = db.prepare('SELECT * FROM projects WHERE token = ?').get(token);
  const result = {
    ...updated,
    selectedFunctions: JSON.parse(updated.selectedFunctions || '[]'),
    pricing: JSON.parse(updated.pricing || '{}'),
    attachments: JSON.parse(updated.attachments || '{"files":[],"links":[]}'),
    costCalculation: updated.costCalculation ? JSON.parse(updated.costCalculation) : undefined,
  };
  res.json(result);
});

// Загрузка файлов
app.post('/api/upload', upload.array('files'), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Файлы не загружены' });
  }

  const files = req.files.map((file) => ({
    id: uuidv4(),
    name: file.originalname,
    type: file.mimetype,
    size: file.size,
    url: `/api/uploads/${file.filename}`,
  }));

  res.json({ files });
});

// Admin routes

// Авторизация
// ВРЕМЕННО ОТКЛЮЧЕНО ДЛЯ ДЕМО - ВСЕГДА ВОЗВРАЩАЕТ ТОКЕН
app.post('/api/admin/login', async (req, res) => {
  try {
    await ensureDbInitialized();
    // ВРЕМЕННО: для демо-теста всегда возвращаем токен без проверки пароля
    console.log('⚠️ DEMO MODE: Login bypassed - generating token without password check');
    const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
    
    // Оригинальный код (закомментирован для демо):
    // const { password } = req.body;
    // if (password === ADMIN_PASSWORD) {
    //   const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '7d' });
    //   res.json({ token });
    // } else {
    //   res.status(401).json({ error: 'Неверный пароль' });
    // }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Тестовый endpoint для проверки данных
app.get('/api/admin/test-data', authenticateAdmin, async (req, res) => {
  try {
    await ensureDbInitialized();
    const directionsCount = (await db.prepare('SELECT COUNT(*) as count FROM directions').all())[0]?.count || 0;
    const functionsCount = (await db.prepare('SELECT COUNT(*) as count FROM functions').all())[0]?.count || 0;
    res.json({
      directions: directionsCount,
      functions: functionsCount,
      dbInitialized: dbInitialized,
      seedDataInitialized: seedDataInitialized,
      usePostgres: USE_POSTGRES,
    });
  } catch (error) {
    console.error('Test data error:', error);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// Функции (CRUD)
app.get('/api/admin/functions', authenticateAdmin, async (req, res) => {
  try {
    await ensureDbInitialized();
    const functions = await db.prepare('SELECT * FROM functions').all();
    const result = (functions || []).map((func) => ({
      ...func,
      tags: JSON.parse(func.tags || '[]'),
      isActive: func.isActive === 1 || func.isActive === true,
    }));
    res.json(result);
  } catch (error) {
    console.error('Error fetching admin functions:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

app.post('/api/admin/functions', authenticateAdmin, (req, res) => {
  const { id, ...funcData } = req.body;
  const funcId = id || uuidv4();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO functions 
    (id, title, shortDescription, fullDescription, category, tags, priceRub, previewMedia, isActive, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    funcId,
    funcData.title,
    funcData.shortDescription,
    funcData.fullDescription,
    funcData.category,
    JSON.stringify(funcData.tags || []),
    funcData.priceRub,
    funcData.previewMedia || null,
    funcData.isActive ? 1 : 0,
    now,
    now
  );

  const created = db.prepare('SELECT * FROM functions WHERE id = ?').get(funcId);
  const result = {
    ...created,
    tags: JSON.parse(created.tags || '[]'),
    isActive: created.isActive === 1,
  };
  res.json(result);
});

app.put('/api/admin/functions/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const funcData = req.body;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE functions SET
    title = ?,
    shortDescription = ?,
    fullDescription = ?,
    category = ?,
    tags = ?,
    priceRub = ?,
    previewMedia = ?,
    isActive = ?,
    updatedAt = ?
    WHERE id = ?
  `).run(
    funcData.title,
    funcData.shortDescription,
    funcData.fullDescription,
    funcData.category,
    JSON.stringify(funcData.tags || []),
    funcData.priceRub,
    funcData.previewMedia || null,
    funcData.isActive ? 1 : 0,
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM functions WHERE id = ?').get(id);
  const result = {
    ...updated,
    tags: JSON.parse(updated.tags || '[]'),
    isActive: updated.isActive === 1,
  };
  res.json(result);
});

app.delete('/api/admin/functions/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM functions WHERE id = ?').run(id);
  res.json({ success: true });
});

// Проекты (Admin)
app.get('/api/admin/projects', authenticateAdmin, async (req, res) => {
  try {
    await ensureDbInitialized();
    const projects = await db.prepare('SELECT * FROM projects ORDER BY "createdAt" DESC').all();
    const result = (projects || []).map((project) => ({
      ...project,
      selectedFunctions: JSON.parse(project.selectedFunctions || '[]'),
      pricing: JSON.parse(project.pricing || '{}'),
      attachments: JSON.parse(project.attachments || '{"files":[],"links":[]}'),
      costCalculation: project.costCalculation ? JSON.parse(project.costCalculation) : undefined,
      calculatorParams: project.calculatorParams ? JSON.parse(project.calculatorParams) : undefined,
    }));
    res.json(result);
  } catch (error) {
    console.error('Error fetching admin projects:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

app.get('/api/admin/projects/:token', authenticateAdmin, (req, res) => {
  const { token } = req.params;
  const project = db.prepare('SELECT * FROM projects WHERE token = ?').get(token);
  if (!project) {
    return res.status(404).json({ error: 'Проект не найден' });
  }
  const result = {
    ...project,
    selectedFunctions: JSON.parse(project.selectedFunctions || '[]'),
    pricing: JSON.parse(project.pricing || '{}'),
    attachments: JSON.parse(project.attachments || '{"files":[],"links":[]}'),
    costCalculation: project.costCalculation ? JSON.parse(project.costCalculation) : undefined,
    calculatorParams: project.calculatorParams ? JSON.parse(project.calculatorParams) : undefined,
  };
  res.json(result);
});

app.put('/api/admin/projects/:token', authenticateAdmin, (req, res) => {
  const { token } = req.params;
  const { ...projectData } = req.body;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE projects SET
    status = ?,
    clientName = ?,
    company = ?,
    city = ?,
    phone = ?,
    email = ?,
    directionId = ?,
    projectTitle = ?,
    mainRequestText = ?,
    selectedFunctions = ?,
    pricing = ?,
    attachments = ?,
    costCalculation = ?,
    calculatorParams = ?,
    updatedAt = ?
    WHERE token = ?
  `).run(
    projectData.status || 'draft',
    projectData.clientName || '',
    projectData.company || '',
    projectData.city || '',
    projectData.phone || '',
    projectData.email || '',
    projectData.directionId || '',
    projectData.projectTitle || '',
    projectData.mainRequestText || '',
    JSON.stringify(projectData.selectedFunctions || []),
    JSON.stringify(projectData.pricing || {}),
    JSON.stringify(projectData.attachments || { files: [], links: [] }),
    projectData.costCalculation ? JSON.stringify(projectData.costCalculation) : null,
    projectData.calculatorParams ? JSON.stringify(projectData.calculatorParams) : null,
    now,
    token
  );

  const updated = db.prepare('SELECT * FROM projects WHERE token = ?').get(token);
  const result = {
    ...updated,
    selectedFunctions: JSON.parse(updated.selectedFunctions || '[]'),
    pricing: JSON.parse(updated.pricing || '{}'),
    attachments: JSON.parse(updated.attachments || '{"files":[],"links":[]}'),
    costCalculation: updated.costCalculation ? JSON.parse(updated.costCalculation) : undefined,
    calculatorParams: updated.calculatorParams ? JSON.parse(updated.calculatorParams) : undefined,
  };
  res.json(result);
});

app.put('/api/admin/projects/:token/status', authenticateAdmin, (req, res) => {
  const { token } = req.params;
  const { status } = req.body;
  const now = new Date().toISOString();

  db.prepare('UPDATE projects SET status = ?, updatedAt = ? WHERE token = ?').run(
    status,
    now,
    token
  );

  const updated = db.prepare('SELECT * FROM projects WHERE token = ?').get(token);
  const result = {
    ...updated,
    selectedFunctions: JSON.parse(updated.selectedFunctions || '[]'),
    pricing: JSON.parse(updated.pricing || '{}'),
    attachments: JSON.parse(updated.attachments || '{"files":[],"links":[]}'),
    costCalculation: updated.costCalculation ? JSON.parse(updated.costCalculation) : undefined,
    calculatorParams: updated.calculatorParams ? JSON.parse(updated.calculatorParams) : undefined,
  };
  res.json(result);
});

// Генерация тестовых проектов для админки
app.post('/api/admin/generate-test-projects', authenticateAdmin, async (req, res) => {
  try {
    await ensureDbInitialized();
    
    const count = parseInt(req.body.count || '8', 10); // По умолчанию 8 проектов
    const now = new Date();
    
    // Тестовые данные
    const testNames = [
      'Иван Петров', 'Мария Сидорова', 'Алексей Козлов', 'Елена Волкова', 
      'Дмитрий Соколов', 'Анна Морозова', 'Сергей Лебедев', 'Ольга Новикова',
      'Павел Федоров', 'Татьяна Михайлова'
    ];
    
    const testCompanies = [
      'ООО "СтройИнвест"', 'АО "ГородСтрой"', 'ИП Козлов', 'ООО "Недвижимость Плюс"',
      'АО "СтройГрупп"', 'ООО "ЭлитСтрой"', 'ИП Волкова', 'ООО "СтройМастер"',
      'АО "СтройПроект"', 'ООО "СтройТех"'
    ];
    
    const testCities = [
      'Москва', 'Санкт-Петербург', 'Екатеринбург', 'Новосибирск', 'Казань',
      'Краснодар', 'Нижний Новгород', 'Челябинск', 'Самара', 'Ростов-на-Дону'
    ];
    
    const testProjectTitles = [
      'Жилой комплекс "Солнечный"', 'Web-платформа для продажи квартир', 
      'Фотореалистичные рендеры коттеджного поселка', 'ЖК "Восток"',
      'Интерактивный макет "Лютик"', 'ЖК "Премиум"', 'Коттеджный поселок "Элит"',
      'Жилой комплекс "Парк"', 'ЖК "Центральный"', 'Коттеджный поселок "Лесной"'
    ];
    
    const testRequestTexts = [
      'Необходимо создать интерактивный 3D-макет жилого комплекса для презентации инвесторам. Требуется реалистичная визуализация с возможностью навигации по территории.',
      'Разработка веб-платформы с интерактивными 3D-турами по квартирам. Интеграция с CRM-системой обязательна.',
      'Создание фотореалистичных 3D-рендеров для рекламных материалов. Требуется высокое качество и детализация.',
      'Интерактивный макет для презентации проекта инвесторам и потенциальным покупателям. Нужна детальная проработка интерьеров.',
      'Веб-платформа с виртуальными турами по квартирам. Требуется интеграция с системой бронирования.',
      'Создание 3D-визуализации жилого комплекса с возможностью кастомизации квартир. Нужна высокая детализация.',
      'Фотореалистичные рендеры коттеджей для рекламной кампании. Требуется проработка экстерьеров и ландшафта.',
      'Интерактивный макет для шоурума. Нужна возможность навигации и изменения материалов отделки.',
      'Веб-платформа для продажи недвижимости с интерактивными турами. Интеграция с CRM обязательна.',
      'Создание 3D-модели коттеджного поселка с детальной проработкой инфраструктуры и ландшафта.'
    ];
    
    const statuses = ['draft', 'quote', 'sent', 'in_work', 'won', 'lost'];
    const directions = ['1', '2', '3', '4', '5', '6'];
    
    // Получаем список функций для случайного выбора
    const functionsQuery = USE_POSTGRES
      ? 'SELECT id FROM functions WHERE isActive = true'
      : 'SELECT id FROM functions WHERE isActive = 1';
    const allFunctions = await db.prepare(functionsQuery).all();
    const functionIds = allFunctions.map(f => f.id);
    
    const generatedProjects = [];
    
    for (let i = 0; i < count; i++) {
      const nameIndex = i % testNames.length;
      const companyIndex = i % testCompanies.length;
      const cityIndex = i % testCities.length;
      const titleIndex = i % testProjectTitles.length;
      const textIndex = i % testRequestTexts.length;
      
      // Случайный статус
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const directionId = directions[Math.floor(Math.random() * directions.length)];
      
      // Случайный выбор функций (от 3 до 12 функций)
      const functionsCount = Math.floor(Math.random() * 10) + 3;
      const selectedFunctions = [];
      const usedFunctionIds = new Set();
      
      for (let j = 0; j < functionsCount; j++) {
        let funcId;
        do {
          funcId = functionIds[Math.floor(Math.random() * functionIds.length)];
        } while (usedFunctionIds.has(funcId));
        usedFunctionIds.add(funcId);
        
        const qty = Math.floor(Math.random() * 3) + 1; // Количество от 1 до 3
        selectedFunctions.push({ functionId: funcId, qty });
      }
      
      // Расчет стоимости (примерная)
      const basePrice = selectedFunctions.reduce((sum, sf) => {
        // Находим цену функции (упрощенно, можно улучшить)
        const funcPrice = 150000; // Средняя цена
        return sum + (funcPrice * sf.qty);
      }, 0);
      
      const discount = Math.random() > 0.7 ? Math.floor(basePrice * 0.1) : 0;
      const finalPrice = basePrice - discount;
      
      // Случайная дата создания (от 30 дней назад до сейчас)
      const daysAgo = Math.floor(Math.random() * 30);
      const createdAt = new Date(now);
      createdAt.setDate(createdAt.getDate() - daysAgo);
      const createdAtISO = createdAt.toISOString();
      
      // Случайная дата обновления (от создания до сейчас)
      const updatedDaysAgo = Math.floor(Math.random() * (daysAgo + 1));
      const updatedAt = new Date(now);
      updatedAt.setDate(updatedAt.getDate() - updatedDaysAgo);
      const updatedAtISO = updatedAt.toISOString();
      
      const project = {
        id: uuidv4(),
        token: `test-project-${Date.now()}-${i}`,
        status,
        clientName: testNames[nameIndex],
        company: testCompanies[companyIndex],
        city: testCities[cityIndex],
        phone: `+7 (${Math.floor(Math.random() * 900) + 100}) ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 90) + 10}-${Math.floor(Math.random() * 90) + 10}`,
        email: `${testNames[nameIndex].toLowerCase().replace(/\s+/g, '.')}@${testCompanies[companyIndex].toLowerCase().replace(/[^a-zа-я0-9]/g, '')}.ru`,
        directionId,
        projectTitle: testProjectTitles[titleIndex],
        mainRequestText: testRequestTexts[textIndex],
        selectedFunctions: JSON.stringify(selectedFunctions),
        pricing: JSON.stringify({
          subtotal: basePrice,
          reserveEnabled: Math.random() > 0.5,
          reservePercent: 10,
          discountPercent: discount > 0 ? Math.floor((discount / basePrice) * 100) : 0,
          discountRub: discount,
          total: finalPrice,
        }),
        attachments: JSON.stringify({
          files: [],
          links: Math.random() > 0.5 ? [`https://example.com/project-${i}-plans.pdf`] : [],
        }),
        createdAt: createdAtISO,
        updatedAt: updatedAtISO,
      };
      
      // Вставляем проект в базу
      if (USE_POSTGRES) {
        const sql = `
          INSERT INTO projects 
          (id, token, status, "clientName", company, city, phone, email, "directionId", "projectTitle", "mainRequestText", "selectedFunctions", pricing, attachments, "createdAt", "updatedAt")
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO NOTHING
        `;
        await db.prepare(sql).run(
          project.id, project.token, project.status, project.clientName, project.company,
          project.city, project.phone, project.email, project.directionId, project.projectTitle,
          project.mainRequestText, project.selectedFunctions, project.pricing, project.attachments,
          project.createdAt, project.updatedAt
        );
      } else {
        db.prepare(`
          INSERT OR IGNORE INTO projects 
          (id, token, status, clientName, company, city, phone, email, directionId, projectTitle, mainRequestText, selectedFunctions, pricing, attachments, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          project.id, project.token, project.status, project.clientName, project.company,
          project.city, project.phone, project.email, project.directionId, project.projectTitle,
          project.mainRequestText, project.selectedFunctions, project.pricing, project.attachments,
          project.createdAt, project.updatedAt
        );
      }
      
      generatedProjects.push(project);
    }
    
    res.json({ 
      success: true, 
      message: `Создано ${generatedProjects.length} тестовых проектов`,
      projects: generatedProjects.map(p => ({ token: p.token, title: p.projectTitle, status: p.status }))
    });
  } catch (error) {
    console.error('Ошибка генерации тестовых проектов:', error);
    res.status(500).json({ error: 'Ошибка генерации тестовых проектов', details: error.message });
  }
});

// Экспорт для Vercel serverless
export default app;

// Запуск локального сервера только если не в serverless окружении
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
