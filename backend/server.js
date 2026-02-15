// Основной Express сервер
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

// Директория для загрузок (создаём сразу, чтобы /api/uploads всегда работал)
const uploadsDir = process.env.VERCEL 
  ? '/tmp/uploads' 
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch (error) {
    console.warn('Could not create uploads directory:', error.message);
  }
}
// Раздача загруженных файлов — всегда монтируем, чтобы превью функций открывались
app.use('/api/uploads', express.static(uploadsDir));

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

// Multer для превью функций (фото/видео)
const previewAllowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.webm'];
const previewUpload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (previewAllowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Для превью допустимы: JPEG, PNG, GIF, WebP, MP4, WebM'));
    }
  },
});

// Инициализация базы данных
const initDatabase = async () => {
  if (USE_POSTGRES) {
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
        "directionId" VARCHAR(255),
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

      CREATE TABLE IF NOT EXISTS training_data (
        id VARCHAR(255) PRIMARY KEY,
        "fileName" TEXT NOT NULL,
        "fileType" VARCHAR(50) NOT NULL,
        "fileUrl" TEXT NOT NULL,
        "fileSize" INTEGER,
        annotation TEXT,
        tags TEXT,
        description TEXT,
        "uploadedBy" TEXT,
        "isActive" INTEGER DEFAULT 1,
        "reviewStatus" VARCHAR(50) DEFAULT 'pending',
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      -- Добавляем поле reviewStatus, если оно еще не существует
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'training_data' AND column_name = 'reviewStatus'
        ) THEN
          ALTER TABLE training_data ADD COLUMN "reviewStatus" VARCHAR(50) DEFAULT 'pending';
        END IF;
      END $$;
      
      -- Добавляем поля costCalculation, calculatorParams, selectedPackageId в projects, если их нет
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'projects' AND column_name = 'costCalculation'
        ) THEN
          ALTER TABLE projects ADD COLUMN "costCalculation" TEXT;
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'projects' AND column_name = 'calculatorParams'
        ) THEN
          ALTER TABLE projects ADD COLUMN "calculatorParams" TEXT;
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'projects' AND column_name = 'selectedPackageId'
        ) THEN
          ALTER TABLE projects ADD COLUMN "selectedPackageId" VARCHAR(50);
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS analysis_feedback (
        id VARCHAR(255) PRIMARY KEY,
        "analysisId" VARCHAR(255) UNIQUE NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        corrections TEXT,
        "reviewedBy" TEXT,
        "reviewedAt" TIMESTAMP,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS ai_rules (
        id VARCHAR(255) PRIMARY KEY,
        "ruleType" VARCHAR(50) NOT NULL,
        "ruleKey" VARCHAR(255) NOT NULL,
        "ruleValue" TEXT NOT NULL,
        "confidence" DECIMAL(3,2) DEFAULT 0.5,
        "usageCount" INTEGER DEFAULT 0,
        "lastUpdated" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE("ruleType", "ruleKey")
      );

      CREATE TABLE IF NOT EXISTS tariff_packages (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        price INTEGER NOT NULL,
        description TEXT,
        items TEXT NOT NULL,
        gradient TEXT NOT NULL,
        "glowColor" VARCHAR(100),
        "accentColor" VARCHAR(50),
        "sortOrder" INTEGER DEFAULT 0,
        "backgroundImage" TEXT,
        "isActive" INTEGER DEFAULT 1
      );
      ALTER TABLE tariff_packages ADD COLUMN IF NOT EXISTS "backgroundImage" TEXT;
      ALTER TABLE tariff_packages ADD COLUMN IF NOT EXISTS "isActive" INTEGER DEFAULT 1;
    `);
  } else {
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

      CREATE TABLE IF NOT EXISTS training_data (
        id TEXT PRIMARY KEY,
        fileName TEXT NOT NULL,
        fileType TEXT NOT NULL,
        fileUrl TEXT NOT NULL,
        fileSize INTEGER,
        annotation TEXT,
        tags TEXT,
        description TEXT,
        uploadedBy TEXT,
        isActive INTEGER DEFAULT 1,
        reviewStatus TEXT DEFAULT 'pending',
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS analysis_feedback (
        id TEXT PRIMARY KEY,
        analysisId TEXT UNIQUE NOT NULL,
        status TEXT DEFAULT 'pending',
        corrections TEXT,
        reviewedBy TEXT,
        reviewedAt TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS ai_rules (
        id TEXT PRIMARY KEY,
        ruleType TEXT NOT NULL,
        ruleKey TEXT NOT NULL,
        ruleValue TEXT NOT NULL,
        confidence REAL DEFAULT 0.5,
        usageCount INTEGER DEFAULT 0,
        lastUpdated TEXT DEFAULT CURRENT_TIMESTAMP,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(ruleType, ruleKey)
      );

      CREATE TABLE IF NOT EXISTS tariff_packages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        description TEXT,
        items TEXT NOT NULL,
        gradient TEXT NOT NULL,
        glowColor TEXT,
        accentColor TEXT,
        sortOrder INTEGER DEFAULT 0,
        backgroundImage TEXT,
        isActive INTEGER DEFAULT 1
      );
    `);
    
    // Пытаемся добавить reviewStatus в существующие таблицы (SQLite)
    // SQLite не поддерживает IF NOT EXISTS для ALTER TABLE, поэтому используем try-catch в JavaScript
    try {
      db.exec('ALTER TABLE training_data ADD COLUMN reviewStatus TEXT DEFAULT \'pending\'');
    } catch (e) {
      // Колонка уже существует, игнорируем ошибку
    }
    
    // Добавляем costCalculation, calculatorParams, selectedPackageId в projects, если их нет
    try {
      const tableInfo = db.prepare('PRAGMA table_info(projects)').all();
      const hasCostCalculation = tableInfo.some(col => col.name === 'costCalculation');
      const hasCalculatorParams = tableInfo.some(col => col.name === 'calculatorParams');
      const hasSelectedPackageId = tableInfo.some(col => col.name === 'selectedPackageId');
      
      if (!hasCostCalculation) {
        db.exec('ALTER TABLE projects ADD COLUMN costCalculation TEXT');
      }
      if (!hasCalculatorParams) {
        db.exec('ALTER TABLE projects ADD COLUMN calculatorParams TEXT');
      }
      if (!hasSelectedPackageId) {
        db.exec('ALTER TABLE projects ADD COLUMN selectedPackageId TEXT');
      }
    } catch (e) {
      // Игнорируем ошибки
      console.warn('Не удалось добавить колонки в projects:', e.message);
    }
    try {
      db.exec('ALTER TABLE tariff_packages ADD COLUMN backgroundImage TEXT');
    } catch (e) {
      // Колонка уже есть
    }
    try {
      db.exec('ALTER TABLE tariff_packages ADD COLUMN isActive INTEGER DEFAULT 1');
    } catch (e) {
      // Колонка уже есть
    }
  }
};

// Дефолтные тарифы для сидирования (как в src/data/tariffs.ts)
const DEFAULT_TARIFF_PACKAGES = [
  { id: 'standard', name: 'Стандарт', price: 6444528, description: 'Минимальный + визуал окружения и интерьеров', items: [{ id: 1, title: 'Соц. инфраструктура ЖК (школы, поликлиника, дет сад)', price: 181760 }, { id: 2, title: 'Отображение маркеров инфраструктуры', price: 147680 }, { id: 3, title: 'Режим смены погоды (лето, зима, осень, дождь)', price: 136320 }, { id: 4, title: 'Соц. инфраструктура ЖК (школы, поликлиника, дет сад)', price: 170400 }, { id: 5, title: 'Добавление точек быстрого перемещения в режиме от 1-го лица', price: 45440 }, { id: 6, title: 'Обзор квартиры whitebox + вид из окна', price: 65888 }, { id: 7, title: 'Расстановка освещения на срезах', price: 147680 }, { id: 8, title: 'Детализированное моделирование окружения 500 м', price: 908800 }], gradient: ['#134e4a', '#0d9488', '#2dd4bf'], glowColor: 'rgba(13, 148, 136, 0.5)', accentColor: '#14b8a6', sortOrder: 0, isActive: 1 },
  { id: 'premium', name: 'Премиум', price: 11556128, description: 'Минимальный + Стандарт + расширенный функционал', items: [{ id: 1, title: 'Аналитика с возможностью просмотра количества показов', price: 250000 }, { id: 2, title: 'Создание интерактивной презентации в проекте', price: 303600 }, { id: 3, title: 'WEB-проект для размещения на сайте', price: 3000000 }, { id: 4, title: 'Отрисовка и подключение мест общего пользования', price: 397600 }, { id: 5, title: 'Расстановка мебели на срезах', price: 170400 }, { id: 6, title: 'Просмотр квартиры от 1-го лица с ремонтом в 3 планировках', price: 990000 }], gradient: ['#422006', '#b45309', '#f59e0b'], glowColor: 'rgba(245, 158, 11, 0.5)', accentColor: '#fbbf24', sortOrder: 1, isActive: 1 },
  { id: 'minimal', name: 'Минимальный', price: 4640560, description: 'Базовый пакет для презентации ЖК', items: [{ id: 1, title: 'Общий обзор застройки ЖК + остальные здания с упрощенными фасадами' }, { id: 2, title: 'Моделирование и расстановка растительности по дендроплану' }, { id: 3, title: 'Подключение остатков и цен (синхронизация с CRM) + отображение блоками' }, { id: 4, title: 'Перемещение по территории от 1-го лица (до 3 локаций) 20 м вокруг' }, { id: 5, title: 'Параметрический фильтр квартир' }, { id: 6, title: 'Режим смены времени суток' }, { id: 7, title: 'Оживление ЖК (машины + люди)' }, { id: 8, title: 'Музыкальное сопровождение (звуки природы)' }, { id: 9, title: 'Интерфейс (с учетом брендбука заказчика)' }, { id: 10, title: 'Высоко детализированное моделирование окружения 200 м' }, { id: 11, title: 'Компас' }, { id: 12, title: 'Исследование территории в режиме полета дрона' }], gradient: ['#475569', '#64748b', '#94a3b8'], glowColor: 'rgba(100, 116, 139, 0.4)', accentColor: '#94a3b8', sortOrder: 2, isActive: 1 },
];

// Инициализация БД
let dbInitialized = false;
const ensureDbInitialized = async () => {
  if (!dbInitialized) {
    try {
      await initDatabase();
      // Сидируем тарифы, если таблица пуста
      const countQuery = USE_POSTGRES ? 'SELECT COUNT(*) as c FROM tariff_packages' : 'SELECT COUNT(*) as c FROM tariff_packages';
      const countRows = await db.prepare(countQuery).all();
      const count = USE_POSTGRES ? countRows[0]?.c ?? 0 : countRows[0]?.c ?? 0;
      if (Number(count) === 0) {
        const insertQuery = USE_POSTGRES
          ? `INSERT INTO tariff_packages (id, name, price, description, items, gradient, "glowColor", "accentColor", "sortOrder", "isActive") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`
          : `INSERT INTO tariff_packages (id, name, price, description, items, gradient, glowColor, accentColor, sortOrder, isActive) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        for (const pkg of DEFAULT_TARIFF_PACKAGES) {
          const params = [pkg.id, pkg.name, pkg.price, pkg.description || null, JSON.stringify(pkg.items), JSON.stringify(pkg.gradient), pkg.glowColor || null, pkg.accentColor || null, pkg.sortOrder ?? 0, pkg.isActive !== undefined ? (pkg.isActive ? 1 : 0) : 1];
          if (USE_POSTGRES) {
            await db.prepare(insertQuery).run(...params);
          } else {
            await db.prepare(insertQuery).run(...params);
          }
        }
      }
      dbInitialized = true;
    } catch (error) {
      console.error('Ошибка инициализации БД:', error);
      throw error;
    }
  }
};

// Middleware для проверки админ-токена
// POST /api/admin/login - Вход в админку
app.post('/api/admin/login', async (req, res) => {
  try {
    const { password } = req.body;
    
    if (password === ADMIN_PASSWORD) {
      const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, success: true });
    } else {
      res.status(401).json({ error: 'Неверный пароль' });
    }
  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({ error: 'Ошибка входа', details: error.message });
  }
});

const authenticateAdmin = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Токен не предоставлен' });
  }
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    res.status(401).json({ error: 'Неверный токен' });
  }
};

// Добавляем эндпоинт для статистики данных обучения
app.get('/api/training-data/stats', async (req, res) => {
  await ensureDbInitialized();
  try {
    // Получаем все обучающие данные
    const trainingQuery = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE "isActive" = 1'
      : 'SELECT * FROM training_data WHERE isActive = 1';
    const trainingRows = await db.prepare(trainingQuery).all();
    
    // Получаем всю обратную связь
    const feedbackQuery = USE_POSTGRES
      ? 'SELECT * FROM analysis_feedback'
      : 'SELECT * FROM analysis_feedback';
    const feedbackRows = await db.prepare(feedbackQuery).all();
    
    // Анализируем данные
    let totalBuildings = 0;
    let totalSelections = 0;
    let totalComments = 0;
    let categoriesCount = {
      building: 0,
      commercial: 0,
      social: 0,
      sports: 0,
      playground: 0,
      other: 0,
      territory: 0,
      greenery: 0,
    };
    
    trainingRows.forEach(row => {
      if (row.annotation) {
        try {
          const annotation = JSON.parse(row.annotation);
          if (annotation.buildings && Array.isArray(annotation.buildings)) {
            totalBuildings += annotation.buildings.length;
            
            // Подсчитываем выделения и комментарии
            annotation.buildings.forEach((building) => {
              if (building.selection) {
                totalSelections++;
                if (building.selection.comment) {
                  totalComments++;
                }
                // Подсчитываем категории выделений
                if (building.selection.category) {
                  const cat = building.selection.category;
                  if (categoriesCount[cat] !== undefined) {
                    categoriesCount[cat]++;
                  }
                }
              }
            });
          }
        } catch (e) {
          console.error('Ошибка парсинга annotation:', e);
        }
      }
    });
    
    const stats = {
      totalImages: trainingRows.length,
      totalBuildings,
      totalSelections,
      totalComments,
      categoriesBreakdown: categoriesCount,
      feedbackEntries: feedbackRows.length,
      feedbackByStatus: {
        pending: feedbackRows.filter((f) => f.status === 'pending').length,
        approved: feedbackRows.filter((f) => f.status === 'approved').length,
        requiresCorrection: feedbackRows.filter((f) => f.status === 'requires_correction').length,
        corrected: feedbackRows.filter((f) => f.status === 'corrected').length,
      },
      dataQuality: {
        imagesWithSelections: trainingRows.filter((row) => {
          try {
            const annotation = row.annotation ? JSON.parse(row.annotation) : {};
            return annotation.buildings && annotation.buildings.some((b) => b.selection);
          } catch {
            return false;
          }
        }).length,
        imagesWithComments: trainingRows.filter((row) => {
          try {
            const annotation = row.annotation ? JSON.parse(row.annotation) : {};
            return annotation.buildings && annotation.buildings.some((b) => b.selection?.comment);
          } catch {
            return false;
          }
        }).length,
        imagesWithFeedback: feedbackRows.length,
      },
      exportReady: trainingRows.length > 0 && totalSelections > 0,
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ error: 'Ошибка получения статистики', details: error.message });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ ОБРАТНОЙ СВЯЗИ ПО АНАЛИЗУ
// ============================================

/**
 * GET /api/analysis-feedback/:analysisId
 * Получить обратную связь по конкретному анализу
 */
app.get('/api/analysis-feedback/:analysisId', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { analysisId } = req.params;
    
    const query = USE_POSTGRES
      ? 'SELECT * FROM analysis_feedback WHERE "analysisId" = $1'
      : 'SELECT * FROM analysis_feedback WHERE analysisId = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(query).get(analysisId)
      : await db.prepare(query).get([analysisId]);
    
    if (!row) {
      return res.status(404).json({ error: 'Обратная связь не найдена' });
    }
    
    const feedback = {
      id: row.id,
      analysisId: row.analysisId,
      status: row.status,
      corrections: row.corrections ? JSON.parse(row.corrections) : null,
      reviewedBy: row.reviewedBy,
      reviewedAt: row.reviewedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(feedback);
  } catch (error) {
    console.error('Ошибка получения обратной связи:', error);
    res.status(500).json({ 
      error: 'Ошибка получения обратной связи',
      details: error.message 
    });
  }
});

/**
 * POST /api/analysis-feedback
 * Создать или обновить обратную связь
 */
app.post('/api/analysis-feedback', async (req, res) => {
  await ensureDbInitialized();
  try {
    const feedback = req.body;
    
    if (!feedback.analysisId) {
      return res.status(400).json({ error: 'Не указан analysisId' });
    }
    
    // Проверяем, существует ли уже обратная связь
    const checkQuery = USE_POSTGRES
      ? 'SELECT id FROM analysis_feedback WHERE "analysisId" = $1'
      : 'SELECT id FROM analysis_feedback WHERE analysisId = ?';
    
    const existing = USE_POSTGRES
      ? await db.prepare(checkQuery).get(feedback.analysisId)
      : await db.prepare(checkQuery).get([feedback.analysisId]);
    
    const correctionsJson = feedback.corrections ? JSON.stringify(feedback.corrections) : null;
    const now = new Date().toISOString();
    
    if (existing) {
      // Обновляем существующую обратную связь
      const updateQuery = USE_POSTGRES
        ? `UPDATE analysis_feedback SET 
            status = $1,
            corrections = $2,
            "reviewedBy" = $3,
            "reviewedAt" = $4,
            "updatedAt" = $5
          WHERE "analysisId" = $6`
        : `UPDATE analysis_feedback SET 
            status = ?,
            corrections = ?,
            reviewedBy = ?,
            reviewedAt = ?,
            updatedAt = ?
          WHERE analysisId = ?`;
      
      const params = USE_POSTGRES
        ? [
            feedback.status || 'pending',
            correctionsJson,
            feedback.reviewedBy || null,
            feedback.reviewedAt || null,
            now,
            feedback.analysisId,
          ]
        : [
            feedback.status || 'pending',
            correctionsJson,
            feedback.reviewedBy || null,
            feedback.reviewedAt || null,
            now,
            feedback.analysisId,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(...params);
      } else {
        await db.prepare(updateQuery).run(...params);
      }
      
      // Получаем обновленную запись
      const getQuery = USE_POSTGRES
        ? 'SELECT * FROM analysis_feedback WHERE "analysisId" = $1'
        : 'SELECT * FROM analysis_feedback WHERE analysisId = ?';
      
      const updated = USE_POSTGRES
        ? await db.prepare(getQuery).get(feedback.analysisId)
        : await db.prepare(getQuery).get([feedback.analysisId]);
      
      res.json({
        id: updated.id,
        analysisId: updated.analysisId,
        status: updated.status,
        corrections: updated.corrections ? JSON.parse(updated.corrections) : null,
        reviewedBy: updated.reviewedBy,
        reviewedAt: updated.reviewedAt,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      });
    } else {
      // Создаем новую обратную связь
      const insertQuery = USE_POSTGRES
        ? `INSERT INTO analysis_feedback (id, "analysisId", status, corrections, "reviewedBy", "reviewedAt", "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`
        : `INSERT INTO analysis_feedback (id, analysisId, status, corrections, reviewedBy, reviewedAt, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
      
      const feedbackId = feedback.id || `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const params = USE_POSTGRES
        ? [
            feedbackId,
            feedback.analysisId,
            feedback.status || 'pending',
            correctionsJson,
            feedback.reviewedBy || null,
            feedback.reviewedAt || null,
            feedback.createdAt || now,
            now,
          ]
        : [
            feedbackId,
            feedback.analysisId,
            feedback.status || 'pending',
            correctionsJson,
            feedback.reviewedBy || null,
            feedback.reviewedAt || null,
            feedback.createdAt || now,
            now,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(insertQuery).run(...params);
      } else {
        await db.prepare(insertQuery).run(...params);
      }
      
      // Получаем созданную запись
      const getQuery = USE_POSTGRES
        ? 'SELECT * FROM analysis_feedback WHERE id = $1'
        : 'SELECT * FROM analysis_feedback WHERE id = ?';
      
      const inserted = USE_POSTGRES
        ? await db.prepare(getQuery).get(feedbackId)
        : await db.prepare(getQuery).get([feedbackId]);
      
      res.json({
        id: inserted.id,
        analysisId: inserted.analysisId,
        status: inserted.status,
        corrections: inserted.corrections ? JSON.parse(inserted.corrections) : null,
        reviewedBy: inserted.reviewedBy,
        reviewedAt: inserted.reviewedAt,
        createdAt: inserted.createdAt,
        updatedAt: inserted.updatedAt,
      });
    }
  } catch (error) {
    console.error('Ошибка сохранения обратной связи:', error);
    res.status(500).json({ 
      error: 'Ошибка сохранения обратной связи',
      details: error.message 
    });
  }
});

/**
 * GET /api/analysis-feedback
 * Получить все обратные связи
 */
app.get('/api/analysis-feedback', async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM analysis_feedback ORDER BY "createdAt" DESC'
      : 'SELECT * FROM analysis_feedback ORDER BY createdAt DESC';
    
    const rows = await db.prepare(query).all();
    
    const feedbacks = rows.map(row => ({
      id: row.id,
      analysisId: row.analysisId,
      status: row.status,
      corrections: row.corrections ? JSON.parse(row.corrections) : null,
      reviewedBy: row.reviewedBy,
      reviewedAt: row.reviewedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    
    res.json(feedbacks);
  } catch (error) {
    console.error('Ошибка получения обратных связей:', error);
    res.status(500).json({ 
      error: 'Ошибка получения обратных связей',
      details: error.message 
    });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ ФУНКЦИЙ
// ============================================

// GET /api/functions - Получить все функции (публичный)
app.get('/api/functions', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  await ensureDbInitialized();
  try {
    const { isActive, category } = req.query;
    let query = USE_POSTGRES
      ? 'SELECT * FROM functions WHERE 1=1'
      : 'SELECT * FROM functions WHERE 1=1';
    
    if (isActive === 'true') {
      // Старые записи без колонки или с NULL считаем активными
      query += USE_POSTGRES ? ' AND ("isActive" = 1 OR "isActive" IS NULL)' : ' AND (isActive = 1 OR isActive IS NULL)';
    }
    
    if (category) {
      query += USE_POSTGRES ? ` AND category = $1` : ` AND category = ?`;
    }
    
    query += USE_POSTGRES ? ' ORDER BY "createdAt" DESC' : ' ORDER BY createdAt DESC';
    
    const rows = category 
      ? (USE_POSTGRES ? await db.prepare(query).all(category) : await db.prepare(query).all([category]))
      : await db.prepare(query).all();
    
    const functions = rows.map(row => ({
      id: row.id,
      title: row.title,
      shortDescription: USE_POSTGRES ? row.shortDescription : row.shortDescription,
      fullDescription: USE_POSTGRES ? row.fullDescription : row.fullDescription,
      category: row.category,
      tags: row.tags ? JSON.parse(row.tags) : [],
      priceRub: row.priceRub || (USE_POSTGRES ? row.priceRub : row.priceRub),
      previewMedia: USE_POSTGRES ? row.previewMedia : row.previewMedia,
      isActive: USE_POSTGRES ? row.isActive === 1 : row.isActive === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    
    res.json(functions);
  } catch (error) {
    console.error('Ошибка получения функций:', error);
    res.status(500).json({ error: 'Ошибка получения функций', details: error.message });
  }
});

// GET /api/admin/functions - Получить все функции (админ)
app.get('/api/admin/functions', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM functions ORDER BY "createdAt" DESC'
      : 'SELECT * FROM functions ORDER BY createdAt DESC';
    
    const rows = await db.prepare(query).all();
    
    const functions = rows.map(row => ({
      id: row.id,
      title: row.title,
      shortDescription: USE_POSTGRES ? row.shortDescription : row.shortDescription,
      fullDescription: USE_POSTGRES ? row.fullDescription : row.fullDescription,
      category: row.category,
      tags: row.tags ? JSON.parse(row.tags) : [],
      priceRub: row.priceRub || (USE_POSTGRES ? row.priceRub : row.priceRub),
      previewMedia: USE_POSTGRES ? row.previewMedia : row.previewMedia,
      isActive: USE_POSTGRES ? row.isActive === 1 : row.isActive === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    
    res.json(functions);
  } catch (error) {
    console.error('Ошибка получения функций:', error);
    res.status(500).json({ error: 'Ошибка получения функций', details: error.message });
  }
});

// POST /api/admin/functions - Создать функцию
app.post('/api/admin/functions', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const func = req.body || {};
    const title = (func.title != null && String(func.title).trim()) ? String(func.title).trim() : '';
    if (!title) {
      return res.status(400).json({ error: 'Название функции обязательно', details: 'title' });
    }
    const funcId = func.id || uuidv4();
    const now = new Date().toISOString();
    const category = (func.category != null && String(func.category).trim()) ? String(func.category).trim() : 'base';

    const insertQuery = USE_POSTGRES
      ? `INSERT INTO functions (id, title, "shortDescription", "fullDescription", category, tags, "priceRub", "previewMedia", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`
      : `INSERT INTO functions (id, title, shortDescription, fullDescription, category, tags, priceRub, previewMedia, isActive, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const params = [
      funcId,
      title,
      func.shortDescription != null ? String(func.shortDescription) : null,
      func.fullDescription != null ? String(func.fullDescription) : null,
      category,
      func.tags ? JSON.stringify(Array.isArray(func.tags) ? func.tags : []) : '[]',
      typeof func.priceRub === 'number' ? func.priceRub : (Number(func.priceRub) || 0),
      func.previewMedia != null ? String(func.previewMedia) : null,
      func.isActive !== undefined ? (func.isActive ? 1 : 0) : 1,
      func.createdAt || now,
      now,
    ];

    if (USE_POSTGRES) {
      await db.prepare(insertQuery).run(...params);
    } else {
      await db.prepare(insertQuery).run(...params); // better-sqlite3 требует spread
    }

    res.json({ id: funcId, ...func, title, category, createdAt: func.createdAt || now, updatedAt: now });
  } catch (error) {
    console.error('Ошибка создания функции:', error);
    res.status(500).json({ error: 'Ошибка создания функции', details: error.message });
  }
});

// POST /api/admin/functions/upload-preview - Загрузить превью (фото/видео) для функции
app.post('/api/admin/functions/upload-preview', authenticateAdmin, (req, res, next) => {
  previewUpload.single('file')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Файл слишком большой (макс. 10 МБ)' : (err.message || 'Ошибка загрузки файла');
      return res.status(400).json({ error: msg, details: err.code || 'upload' });
    }
    next();
  });
}, (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не выбран', details: 'file' });
  }
  const url = '/api/uploads/' + req.file.filename;
  res.json({ url });
});

// PUT /api/admin/functions/:id - Обновить функцию
app.put('/api/admin/functions/:id', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    const func = req.body;
    const now = new Date().toISOString();
    
    const updateQuery = USE_POSTGRES
      ? `UPDATE functions SET 
          title = $1,
          "shortDescription" = $2,
          "fullDescription" = $3,
          category = $4,
          tags = $5,
          "priceRub" = $6,
          "previewMedia" = $7,
          "isActive" = $8,
          "updatedAt" = $9
         WHERE id = $10`
      : `UPDATE functions SET 
          title = ?,
          shortDescription = ?,
          fullDescription = ?,
          category = ?,
          tags = ?,
          priceRub = ?,
          previewMedia = ?,
          isActive = ?,
          updatedAt = ?
         WHERE id = ?`;
    
    const params = USE_POSTGRES
      ? [
          func.title,
          func.shortDescription || null,
          func.fullDescription || null,
          func.category,
          func.tags ? JSON.stringify(func.tags) : '[]',
          func.priceRub || 0,
          func.previewMedia || null,
          func.isActive !== undefined ? (func.isActive ? 1 : 0) : 1,
          now,
          id,
        ]
      : [
          func.title,
          func.shortDescription || null,
          func.fullDescription || null,
          func.category,
          func.tags ? JSON.stringify(func.tags) : '[]',
          func.priceRub || 0,
          func.previewMedia || null,
          func.isActive !== undefined ? (func.isActive ? 1 : 0) : 1,
          now,
          id,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    res.json({ ...func, id, updatedAt: now });
  } catch (error) {
    console.error('Ошибка обновления функции:', error);
    res.status(500).json({ error: 'Ошибка обновления функции', details: error.message });
  }
});

// DELETE /api/admin/functions/:id - Удалить функцию
app.delete('/api/admin/functions/:id', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    
    const deleteQuery = USE_POSTGRES
      ? 'DELETE FROM functions WHERE id = $1'
      : 'DELETE FROM functions WHERE id = ?';
    
    if (USE_POSTGRES) {
      await db.prepare(deleteQuery).run(id);
    } else {
      await db.prepare(deleteQuery).run(id);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка удаления функции:', error);
    res.status(500).json({ error: 'Ошибка удаления функции', details: error.message });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ ТАРИФОВ
// ============================================

// Маппинг строго: колонка БД -> поле ответа (name, description, price — для связи с формой и клиентом)
function mapTariffRow(row) {
  return {
    id: row.id,
    name: row.name ?? '',
    price: row.price ?? 0,
    description: row.description ?? '',
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items ?? []),
    gradient: typeof row.gradient === 'string' ? JSON.parse(row.gradient) : (row.gradient ?? ['#475569', '#64748b', '#94a3b8']),
    glowColor: row.glowColor ?? '',
    accentColor: row.accentColor ?? '',
    backgroundImage: row.backgroundImage ?? '',
    isActive: USE_POSTGRES ? row.isActive === 1 : (row.isActive === 1 || row.isActive == null),
  };
}

// GET /api/tariffs - Получить тарифы (публичный)
app.get('/api/tariffs', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  await ensureDbInitialized();
  try {
    const { isActive } = req.query;
    let query = USE_POSTGRES
      ? 'SELECT * FROM tariff_packages WHERE 1=1'
      : 'SELECT * FROM tariff_packages WHERE 1=1';
    if (isActive === 'true') {
      // Существующие строки без колонки или с NULL считаем активными
      query += USE_POSTGRES ? ' AND ("isActive" = 1 OR "isActive" IS NULL)' : ' AND (isActive = 1 OR isActive IS NULL)';
    }
    query += USE_POSTGRES ? ' ORDER BY "sortOrder" ASC, id ASC' : ' ORDER BY sortOrder ASC, id ASC';
    const rows = await db.prepare(query).all();
    res.json(rows.map(mapTariffRow));
  } catch (error) {
    console.error('Ошибка получения тарифов:', error);
    res.status(500).json({ error: 'Ошибка получения тарифов', details: error.message });
  }
});

// GET /api/admin/tariffs - Получить тарифы (админ)
app.get('/api/admin/tariffs', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM tariff_packages ORDER BY "sortOrder" ASC, id ASC'
      : 'SELECT * FROM tariff_packages ORDER BY sortOrder ASC, id ASC';
    const rows = await db.prepare(query).all();
    res.json(rows.map(mapTariffRow));
  } catch (error) {
    console.error('Ошибка получения тарифов:', error);
    res.status(500).json({ error: 'Ошибка получения тарифов', details: error.message });
  }
});

// POST /api/admin/tariffs - Создать тариф (если передан body.id — использовать его, иначе сгенерировать)
app.post('/api/admin/tariffs', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const body = req.body;
    const name = body.name != null ? String(body.name).trim() : '';
    if (!name) {
      return res.status(400).json({ error: 'Название тарифа обязательно' });
    }
    const id = body.id && String(body.id).trim() ? String(body.id).trim() : (name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'tariff') + '-' + Date.now();
    const price = typeof body.price === 'number' ? body.price : Number(body.price) || 0;
    const description = body.description != null ? String(body.description) : '';
    const items = body.items != null ? JSON.stringify(Array.isArray(body.items) ? body.items : []) : '[]';
    const gradient = body.gradient != null ? JSON.stringify(Array.isArray(body.gradient) ? body.gradient : ['#475569', '#64748b', '#94a3b8']) : '["#475569","#64748b","#94a3b8"]';
    const glowColor = body.glowColor != null ? String(body.glowColor) : null;
    const accentColor = body.accentColor != null ? String(body.accentColor) : null;
    const sortOrder = typeof body.sortOrder === 'number' ? body.sortOrder : (Number(body.sortOrder) || 0);
    const backgroundImage = body.backgroundImage != null ? String(body.backgroundImage) : null;
    const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : 1;

    const countQuery = USE_POSTGRES ? 'SELECT COUNT(*) as c FROM tariff_packages' : 'SELECT COUNT(*) as c FROM tariff_packages';
    const countRows = await db.prepare(countQuery).all();
    const maxOrder = Number(countRows[0]?.c ?? 0);
    const insertSortOrder = typeof body.sortOrder === 'number' ? body.sortOrder : maxOrder;

    const insertQuery = USE_POSTGRES
      ? `INSERT INTO tariff_packages (id, name, price, description, items, gradient, "glowColor", "accentColor", "sortOrder", "backgroundImage", "isActive") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`
      : 'INSERT INTO tariff_packages (id, name, price, description, items, gradient, glowColor, accentColor, sortOrder, backgroundImage, isActive) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    const params = [id, name, price, description, items, gradient, glowColor, accentColor, insertSortOrder, backgroundImage, isActive];
    if (USE_POSTGRES) {
      await db.prepare(insertQuery).run(...params);
    } else {
      await db.prepare(insertQuery).run(...params);
    }
    const getQuery = USE_POSTGRES ? 'SELECT * FROM tariff_packages WHERE id = $1' : 'SELECT * FROM tariff_packages WHERE id = ?';
    const row = USE_POSTGRES ? await db.prepare(getQuery).get(id) : await db.prepare(getQuery).get([id]);
    res.status(201).json(mapTariffRow(row));
  } catch (error) {
    console.error('Ошибка создания тарифа:', error);
    res.status(500).json({ error: 'Ошибка создания тарифа', details: error.message });
  }
});

// PUT /api/admin/tariffs/:id - Обновить тариф (или создать, если нет в БД — upsert)
app.put('/api/admin/tariffs/:id', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    const body = req.body;
    const getQuery = USE_POSTGRES ? 'SELECT * FROM tariff_packages WHERE id = $1' : 'SELECT * FROM tariff_packages WHERE id = ?';
    const existing = USE_POSTGRES ? await db.prepare(getQuery).get(id) : await db.prepare(getQuery).get([id]);

    if (!existing) {
      // Тарифа нет в БД (например, показывался из сида на фронте) — создаём запись
      const name = body.name != null ? String(body.name).trim() : '';
      const price = typeof body.price === 'number' ? body.price : Number(body.price) || 0;
      const description = body.description != null ? String(body.description) : '';
      const items = body.items != null ? JSON.stringify(Array.isArray(body.items) ? body.items : []) : '[]';
      const gradient = body.gradient != null ? JSON.stringify(Array.isArray(body.gradient) && body.gradient.length >= 3 ? body.gradient.slice(0, 3) : ['#475569', '#64748b', '#94a3b8']) : '["#475569","#64748b","#94a3b8"]';
      const glowColor = body.glowColor != null ? String(body.glowColor) : null;
      const accentColor = body.accentColor != null ? String(body.accentColor) : null;
      const sortOrder = typeof body.sortOrder === 'number' ? body.sortOrder : 0;
      const backgroundImage = body.backgroundImage != null ? String(body.backgroundImage) : null;
      const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : 1;

      const insertQuery = USE_POSTGRES
        ? `INSERT INTO tariff_packages (id, name, price, description, items, gradient, "glowColor", "accentColor", "sortOrder", "backgroundImage", "isActive") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`
        : 'INSERT INTO tariff_packages (id, name, price, description, items, gradient, glowColor, accentColor, sortOrder, backgroundImage, isActive) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
      const insertParams = [id, name, price, description, items, gradient, glowColor, accentColor, sortOrder, backgroundImage, isActive];
      if (USE_POSTGRES) {
        await db.prepare(insertQuery).run(...insertParams);
      } else {
        await db.prepare(insertQuery).run(...insertParams);
      }
      const row = USE_POSTGRES ? await db.prepare(getQuery).get(id) : await db.prepare(getQuery).get([id]);
      return res.json(mapTariffRow(row));
    }

    const name = body.name !== undefined ? body.name : existing.name;
    const price = body.price !== undefined ? body.price : existing.price;
    const description = body.description !== undefined ? body.description : existing.description;
    const items = body.items !== undefined ? JSON.stringify(body.items) : existing.items;
    const gradient = body.gradient !== undefined ? JSON.stringify(body.gradient) : existing.gradient;
    const glowColor = body.glowColor !== undefined ? body.glowColor : existing.glowColor;
    const accentColor = body.accentColor !== undefined ? body.accentColor : existing.accentColor;
    const sortOrder = body.sortOrder !== undefined ? body.sortOrder : existing.sortOrder;
    const backgroundImage = body.backgroundImage !== undefined ? body.backgroundImage : (existing.backgroundImage ?? null);
    const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : (existing.isActive === 1 || existing.isActive == null ? 1 : 0);

    const updateQuery = USE_POSTGRES
      ? `UPDATE tariff_packages SET name = $1, price = $2, description = $3, items = $4, gradient = $5, "glowColor" = $6, "accentColor" = $7, "sortOrder" = $8, "backgroundImage" = $9, "isActive" = $10 WHERE id = $11`
      : 'UPDATE tariff_packages SET name = ?, price = ?, description = ?, items = ?, gradient = ?, glowColor = ?, accentColor = ?, sortOrder = ?, backgroundImage = ?, isActive = ? WHERE id = ?';
    const params = [name, price, description, items, gradient, glowColor || null, accentColor || null, sortOrder, backgroundImage, isActive, id];
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    const updated = USE_POSTGRES ? await db.prepare(getQuery).get(id) : await db.prepare(getQuery).get([id]);
    res.json(mapTariffRow(updated));
  } catch (error) {
    console.error('Ошибка обновления тарифа:', error);
    res.status(500).json({ error: 'Ошибка обновления тарифа', details: error.message });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ ПРОЕКТОВ
// ============================================

// GET /api/admin/projects - Получить все проекты
app.get('/api/admin/projects', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM projects ORDER BY "createdAt" DESC'
      : 'SELECT * FROM projects ORDER BY createdAt DESC';
    
    const rows = await db.prepare(query).all();
    
    const projects = rows.map(row => {
      const project = {
        id: row.id,
        token: row.token,
        status: row.status,
        clientName: row.clientName,
        company: row.company,
        city: row.city,
        phone: row.phone,
        email: row.email,
        directionId: row.directionId,
        projectTitle: row.projectTitle,
        mainRequestText: row.mainRequestText,
        selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
        pricing: row.pricing ? JSON.parse(row.pricing) : null,
        attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
        costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
        calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
      return project;
    });
    
    res.json(projects);
  } catch (error) {
    console.error('Ошибка получения проектов:', error);
    res.status(500).json({ error: 'Ошибка получения проектов', details: error.message });
  }
});

// GET /api/projects/:token - Получить проект по токену
app.get('/api/projects/:token', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    
    const query = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(query).get(token)
      : await db.prepare(query).get([token]);
    
    if (!row) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    
    const project = {
      id: row.id,
      token: row.token,
      status: row.status,
      clientName: row.clientName,
      company: row.company,
      city: row.city,
      phone: row.phone,
      email: row.email,
      directionId: row.directionId,
      projectTitle: row.projectTitle,
      mainRequestText: row.mainRequestText,
      selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
      selectedPackageId: row.selectedPackageId || null,
      pricing: row.pricing ? JSON.parse(row.pricing) : null,
      attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
      costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
      calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(project);
  } catch (error) {
    console.error('Ошибка получения проекта:', error);
    res.status(500).json({ error: 'Ошибка получения проекта', details: error.message });
  }
});

// PUT /api/projects/:token - Создать или обновить проект
app.put('/api/projects/:token', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    const project = req.body;
    
    // Проверяем, существует ли проект
    const checkQuery = USE_POSTGRES
      ? 'SELECT id FROM projects WHERE token = $1'
      : 'SELECT id FROM projects WHERE token = ?';
    
    const existing = USE_POSTGRES
      ? await db.prepare(checkQuery).get(token)
      : await db.prepare(checkQuery).get([token]);
    
    const now = new Date().toISOString();
    
    if (existing) {
      // Обновляем существующий проект
      const updateQuery = USE_POSTGRES
        ? `UPDATE projects SET 
            status = $1,
            "clientName" = $2,
            company = $3,
            city = $4,
            phone = $5,
            email = $6,
            "directionId" = $7,
            "projectTitle" = $8,
            "mainRequestText" = $9,
            "selectedFunctions" = $10,
            "selectedPackageId" = $11,
            pricing = $12,
            attachments = $13,
            "costCalculation" = $14,
            "calculatorParams" = $15,
            "updatedAt" = $16
           WHERE token = $17`
        : `UPDATE projects SET 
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
            selectedPackageId = ?,
            pricing = ?,
            attachments = ?,
            costCalculation = ?,
            calculatorParams = ?,
            updatedAt = ?
           WHERE token = ?`;
      
      const params = USE_POSTGRES
        ? [
            project.status || 'draft',
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.selectedPackageId || null,
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            now,
            token,
          ]
        : [
            project.status || 'draft',
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.selectedPackageId || null,
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            now,
            token,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(...params);
      } else {
        await db.prepare(updateQuery).run(...params);
      }
    } else {
      // Создаем новый проект
      const projectId = project.id || uuidv4();
      const insertQuery = USE_POSTGRES
        ? `INSERT INTO projects (id, token, status, "clientName", company, city, phone, email, "directionId", "projectTitle", "mainRequestText", "selectedFunctions", "selectedPackageId", pricing, attachments, "costCalculation", "calculatorParams", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`
        : `INSERT INTO projects (id, token, status, clientName, company, city, phone, email, directionId, projectTitle, mainRequestText, selectedFunctions, selectedPackageId, pricing, attachments, costCalculation, calculatorParams, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      
      const params = USE_POSTGRES
        ? [
            projectId,
            token,
            project.status || 'draft',
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.selectedPackageId || null,
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            project.createdAt || now,
            now,
          ]
        : [
            projectId,
            token,
            project.status || 'draft',
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.selectedPackageId || null,
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            project.createdAt || now,
            now,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(insertQuery).run(...params);
      } else {
        await db.prepare(insertQuery).run(...params);
      }
    }
    
    // Возвращаем обновленный проект
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(token)
      : await db.prepare(getQuery).get([token]);
    
    const result = {
      id: row.id,
      token: row.token,
      status: row.status,
      clientName: row.clientName,
      company: row.company,
      city: row.city,
      phone: row.phone,
      email: row.email,
      directionId: row.directionId,
      projectTitle: row.projectTitle,
      mainRequestText: row.mainRequestText,
      selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
      selectedPackageId: row.selectedPackageId || null,
      pricing: row.pricing ? JSON.parse(row.pricing) : null,
      attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
      costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
      calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(result);
  } catch (error) {
    console.error('Ошибка сохранения проекта:', error);
    res.status(500).json({ error: 'Ошибка сохранения проекта', details: error.message });
  }
});

// GET /api/admin/projects/:token - Получить проект (админ)
app.get('/api/admin/projects/:token', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    
    const query = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(query).get(token)
      : await db.prepare(query).get([token]);
    
    if (!row) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    
    const project = {
      id: row.id,
      token: row.token,
      status: row.status,
      clientName: row.clientName,
      company: row.company,
      city: row.city,
      phone: row.phone,
      email: row.email,
      directionId: row.directionId,
      projectTitle: row.projectTitle,
      mainRequestText: row.mainRequestText,
      selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
      selectedPackageId: row.selectedPackageId || null,
      pricing: row.pricing ? JSON.parse(row.pricing) : null,
      attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
      costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
      calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(project);
  } catch (error) {
    console.error('Ошибка получения проекта:', error);
    res.status(500).json({ error: 'Ошибка получения проекта', details: error.message });
  }
});

// PUT /api/admin/projects/:token - Обновить проект (админ)
app.put('/api/admin/projects/:token', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    const project = req.body;
    const now = new Date().toISOString();
    
    const updateQuery = USE_POSTGRES
      ? `UPDATE projects SET 
          status = $1,
          "clientName" = $2,
          company = $3,
          city = $4,
          phone = $5,
          email = $6,
          "directionId" = $7,
          "projectTitle" = $8,
          "mainRequestText" = $9,
          "selectedFunctions" = $10,
          pricing = $11,
          attachments = $12,
          "costCalculation" = $13,
          "calculatorParams" = $14,
          "updatedAt" = $15
         WHERE token = $16`
      : `UPDATE projects SET 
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
         WHERE token = ?`;
    
    const params = USE_POSTGRES
      ? [
          project.status || 'draft',
          project.clientName || null,
          project.company || null,
          project.city || null,
          project.phone || null,
          project.email || null,
          project.directionId || null,
          project.projectTitle || null,
          project.mainRequestText || null,
          project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
          project.pricing ? JSON.stringify(project.pricing) : null,
          project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
          project.costCalculation ? JSON.stringify(project.costCalculation) : null,
          project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
          now,
          token,
        ]
      : [
          project.status || 'draft',
          project.clientName || null,
          project.company || null,
          project.city || null,
          project.phone || null,
          project.email || null,
          project.directionId || null,
          project.projectTitle || null,
          project.mainRequestText || null,
          project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
          project.pricing ? JSON.stringify(project.pricing) : null,
          project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
          project.costCalculation ? JSON.stringify(project.costCalculation) : null,
          project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
          now,
          token,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    // Возвращаем обновленный проект
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(token)
      : await db.prepare(getQuery).get([token]);
    
    const result = {
      id: row.id,
      token: row.token,
      status: row.status,
      clientName: row.clientName,
      company: row.company,
      city: row.city,
      phone: row.phone,
      email: row.email,
      directionId: row.directionId,
      projectTitle: row.projectTitle,
      mainRequestText: row.mainRequestText,
      selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
      selectedPackageId: row.selectedPackageId || null,
      pricing: row.pricing ? JSON.parse(row.pricing) : null,
      attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
      costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
      calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(result);
  } catch (error) {
    console.error('Ошибка обновления проекта:', error);
    res.status(500).json({ error: 'Ошибка обновления проекта', details: error.message });
  }
});

// PUT /api/admin/projects/:token/status - Изменить статус проекта
app.put('/api/admin/projects/:token/status', authenticateAdmin, async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    const { status } = req.body;
    const now = new Date().toISOString();
    
    const updateQuery = USE_POSTGRES
      ? `UPDATE projects SET status = $1, "updatedAt" = $2 WHERE token = $3`
      : `UPDATE projects SET status = ?, updatedAt = ? WHERE token = ?`;
    
    const params = USE_POSTGRES ? [status, now, token] : [status, now, token];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    res.json({ success: true, status });
  } catch (error) {
    console.error('Ошибка изменения статуса проекта:', error);
    res.status(500).json({ error: 'Ошибка изменения статуса проекта', details: error.message });
  }
});

// DELETE /api/admin/projects/:token - Удалить проект (админ)
app.delete('/api/admin/projects/:token', authenticateAdmin, async (req, res) => {
  try {
    await ensureDbInitialized();
    const { token } = req.params;
    const deleteQuery = USE_POSTGRES
      ? 'DELETE FROM projects WHERE token = $1'
      : 'DELETE FROM projects WHERE token = ?';
    const params = [token];
    const result = await db.prepare(deleteQuery).run(...params);
    const deleted = Number(result?.changes) ?? 0;
    if (deleted === 0) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    res.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Ошибка удаления проекта:', msg);
    res.status(500).json({ error: 'Ошибка удаления проекта', details: msg });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ ОБУЧАЮЩИХ ДАННЫХ
// ============================================

// GET /api/training-data - Получить все обучающие данные
app.get('/api/training-data', async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE "isActive" = 1 ORDER BY "createdAt" DESC'
      : 'SELECT * FROM training_data WHERE isActive = 1 ORDER BY createdAt DESC';
    
    const rows = await db.prepare(query).all();
    
    const trainingData = rows.map(row => ({
      id: row.id,
      fileName: USE_POSTGRES ? row.fileName : row.fileName,
      fileType: USE_POSTGRES ? row.fileType : row.fileType,
      fileUrl: USE_POSTGRES ? row.fileUrl : row.fileUrl,
      fileSize: row.fileSize,
      annotation: row.annotation ? JSON.parse(row.annotation) : null,
      tags: row.tags ? JSON.parse(row.tags) : [],
      description: USE_POSTGRES ? row.description : row.description,
      uploadedBy: USE_POSTGRES ? row.uploadedBy : row.uploadedBy,
      isActive: USE_POSTGRES ? row.isActive === 1 : row.isActive === 1,
      reviewStatus: (USE_POSTGRES ? row.reviewStatus : row.reviewStatus) || 'pending',
      uploadedAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    
    res.json(trainingData);
  } catch (error) {
    console.error('Ошибка получения обучающих данных:', error);
    res.status(500).json({ error: 'Ошибка получения обучающих данных', details: error.message });
  }
});

// GET /api/training-data/:id - Получить обучающие данные по ID
app.get('/api/training-data/:id', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    
    const query = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE id = $1'
      : 'SELECT * FROM training_data WHERE id = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(query).get(id)
      : await db.prepare(query).get([id]);
    
    if (!row) {
      return res.status(404).json({ error: 'Обучающие данные не найдены' });
    }
    
    const trainingData = {
      id: row.id,
      fileName: USE_POSTGRES ? row.fileName : row.fileName,
      fileType: USE_POSTGRES ? row.fileType : row.fileType,
      fileUrl: USE_POSTGRES ? row.fileUrl : row.fileUrl,
      fileSize: row.fileSize,
      annotation: row.annotation ? JSON.parse(row.annotation) : null,
      tags: row.tags ? JSON.parse(row.tags) : [],
      description: USE_POSTGRES ? row.description : row.description,
      uploadedBy: USE_POSTGRES ? row.uploadedBy : row.uploadedBy,
      isActive: USE_POSTGRES ? row.isActive === 1 : row.isActive === 1,
      reviewStatus: (USE_POSTGRES ? row.reviewStatus : row.reviewStatus) || 'pending',
      uploadedAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(trainingData);
  } catch (error) {
    console.error('Ошибка получения обучающих данных:', error);
    res.status(500).json({ error: 'Ошибка получения обучающих данных', details: error.message });
  }
});

// POST /api/training-data - Загрузить обучающие данные
app.post('/api/training-data', upload.single('file'), async (req, res) => {
  await ensureDbInitialized();
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Файл не загружен' });
    }
    
    const fileId = uuidv4();
    const fileUrl = `/api/uploads/${req.file.filename}`;
    const now = new Date().toISOString();
    
    const annotation = req.body.annotation ? JSON.parse(req.body.annotation) : null;
    const tags = req.body.tags ? JSON.parse(req.body.tags) : [];
    const description = req.body.description || '';
    
    const insertQuery = USE_POSTGRES
      ? `INSERT INTO training_data (id, "fileName", "fileType", "fileUrl", "fileSize", annotation, tags, description, "uploadedBy", "isActive", "reviewStatus", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`
      : `INSERT INTO training_data (id, fileName, fileType, fileUrl, fileSize, annotation, tags, description, uploadedBy, isActive, reviewStatus, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    const fileType = req.file.mimetype.startsWith('image/') ? 'image' : 
                     req.file.mimetype === 'application/pdf' ? 'pdf' :
                     req.file.mimetype.includes('dwg') ? 'dwg' : 'document';
    
    const params = USE_POSTGRES
      ? [
          fileId,
          req.file.originalname,
          fileType,
          fileUrl,
          req.file.size,
          annotation ? JSON.stringify(annotation) : null,
          tags.length > 0 ? JSON.stringify(tags) : '[]',
          description || null,
          req.body.uploadedBy || null,
          1,
          'pending', // reviewStatus
          now,
          now,
        ]
      : [
          fileId,
          req.file.originalname,
          fileType,
          fileUrl,
          req.file.size,
          annotation ? JSON.stringify(annotation) : null,
          tags.length > 0 ? JSON.stringify(tags) : '[]',
          description || null,
          req.body.uploadedBy || null,
          1,
          'pending', // reviewStatus
          now,
          now,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(insertQuery).run(...params);
    } else {
      await db.prepare(insertQuery).run(...params);
    }
    
    res.json({
      id: fileId,
      fileName: req.file.originalname,
      fileType,
      fileUrl,
      fileSize: req.file.size,
      annotation,
      tags,
      description: description || null,
      uploadedBy: req.body.uploadedBy || null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    console.error('Ошибка загрузки обучающих данных:', error);
    res.status(500).json({ error: 'Ошибка загрузки обучающих данных', details: error.message });
  }
});

// PUT /api/training-data/:id - Обновить обучающие данные
app.put('/api/training-data/:id', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    const data = req.body;
    const now = new Date().toISOString();
    
    // Получаем текущие данные
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE id = $1'
      : 'SELECT * FROM training_data WHERE id = ?';
    
    const currentRow = USE_POSTGRES
      ? await db.prepare(getQuery).get(id)
      : await db.prepare(getQuery).get([id]);
    
    if (!currentRow) {
      return res.status(404).json({ error: 'Обучающие данные не найдены' });
    }
    
    // Обновляем только переданные поля
    const annotation = data.annotation !== undefined 
      ? (data.annotation ? JSON.stringify(data.annotation) : currentRow.annotation)
      : currentRow.annotation;
    const tags = data.tags !== undefined
      ? (data.tags ? JSON.stringify(data.tags) : currentRow.tags || '[]')
      : currentRow.tags || '[]';
    const description = data.description !== undefined ? data.description : (USE_POSTGRES ? currentRow.description : currentRow.description);
    const reviewStatus = data.reviewStatus !== undefined ? data.reviewStatus : (USE_POSTGRES ? currentRow.reviewStatus : currentRow.reviewStatus) || 'pending';
    
    const updateQuery = USE_POSTGRES
      ? `UPDATE training_data SET 
          annotation = $1,
          tags = $2,
          description = $3,
          "reviewStatus" = $4,
          "updatedAt" = $5
         WHERE id = $6`
      : `UPDATE training_data SET 
          annotation = ?,
          tags = ?,
          description = ?,
          reviewStatus = ?,
          updatedAt = ?
         WHERE id = ?`;
    
    const params = USE_POSTGRES
      ? [
          annotation,
          tags,
          description || null,
          reviewStatus,
          now,
          id,
        ]
      : [
          annotation,
          tags,
          description || null,
          reviewStatus,
          now,
          id,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    // Возвращаем обновленные данные (используем уже существующий getQuery)
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(id)
      : await db.prepare(getQuery).get([id]);
    
    const result = {
      id: row.id,
      fileName: USE_POSTGRES ? row.fileName : row.fileName,
      fileType: USE_POSTGRES ? row.fileType : row.fileType,
      fileUrl: USE_POSTGRES ? row.fileUrl : row.fileUrl,
      fileSize: row.fileSize,
      annotation: row.annotation ? JSON.parse(row.annotation) : null,
      tags: row.tags ? JSON.parse(row.tags) : [],
      description: USE_POSTGRES ? row.description : row.description,
      uploadedBy: USE_POSTGRES ? row.uploadedBy : row.uploadedBy,
      isActive: USE_POSTGRES ? row.isActive === 1 : row.isActive === 1,
      reviewStatus: (USE_POSTGRES ? row.reviewStatus : row.reviewStatus) || 'pending',
      uploadedAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    // Автоматически обновляем правила AI, если статус изменен на 'approved'
    const oldStatus = (USE_POSTGRES ? currentRow.reviewStatus : currentRow.reviewStatus) || 'pending';
    if (reviewStatus === 'approved' && oldStatus !== 'approved') {
              try {
                const { updateAIRules } = await import('./ai-learning.js');
                // Запускаем обновление асинхронно, не блокируя ответ
                updateAIRules().catch(err => {
                  console.warn('Фоновая ошибка обновления правил AI:', err);
                });
              } catch (err) {
                // Игнорируем ошибки обновления правил
                console.warn('Не удалось запустить обновление правил AI:', err);
              }
            }
            
            res.json(result);
          } catch (error) {
            console.error('Ошибка обновления обучающих данных:', error);
            res.status(500).json({ error: 'Ошибка обновления обучающих данных', details: error.message });
          }
        });

// DELETE /api/training-data/:id - Удалить обучающие данные
app.delete('/api/training-data/:id', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { id } = req.params;
    
    // Получаем информацию о файле перед удалением
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE id = $1'
      : 'SELECT * FROM training_data WHERE id = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(id)
      : await db.prepare(getQuery).get([id]);
    
    if (row && row.fileUrl) {
      // Удаляем файл с диска
      try {
        const fileName = row.fileUrl.replace('/api/uploads/', '');
        const filePath = path.join(uploadsDir, fileName);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (fileError) {
        console.warn('Не удалось удалить файл:', fileError);
      }
    }
    
    // Удаляем запись из базы данных
    const deleteQuery = USE_POSTGRES
      ? 'DELETE FROM training_data WHERE id = $1'
      : 'DELETE FROM training_data WHERE id = ?';
    
    if (USE_POSTGRES) {
      await db.prepare(deleteQuery).run(id);
    } else {
      await db.prepare(deleteQuery).run(id);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка удаления обучающих данных:', error);
    res.status(500).json({ error: 'Ошибка удаления обучающих данных', details: error.message });
  }
});

// ============================================
// ЭНДПОИНТЫ ДЛЯ НАПРАВЛЕНИЙ
// ============================================

// GET /api/directions - Получить все направления
app.get('/api/directions', async (req, res) => {
  await ensureDbInitialized();
  try {
    const query = USE_POSTGRES
      ? 'SELECT * FROM directions ORDER BY title'
      : 'SELECT * FROM directions ORDER BY title';
    
    const rows = await db.prepare(query).all();
    
    const directions = rows.map(row => ({
      id: row.id,
      title: row.title,
      description: USE_POSTGRES ? row.description : row.description,
      previewMedia: USE_POSTGRES ? row.previewMedia : row.previewMedia,
    }));
    
    res.json(directions);
  } catch (error) {
    console.error('Ошибка получения направлений:', error);
    res.status(500).json({ error: 'Ошибка получения направлений', details: error.message });
  }
});

// ============================================
// ДОПОЛНИТЕЛЬНЫЕ ЭНДПОИНТЫ ДЛЯ ПРОЕКТОВ
// ============================================

// POST /api/projects/:token/send - Отправить проект
app.post('/api/projects/:token/send', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    const project = req.body;
    const now = new Date().toISOString();
    
    // Проверяем, существует ли проект
    const checkQuery = USE_POSTGRES
      ? 'SELECT id FROM projects WHERE token = $1'
      : 'SELECT id FROM projects WHERE token = ?';
    
    const existing = USE_POSTGRES
      ? await db.prepare(checkQuery).get(token)
      : await db.prepare(checkQuery).get([token]);
    
    if (existing) {
      // Обновляем существующий проект со статусом 'sent'
      const updateQuery = USE_POSTGRES
        ? `UPDATE projects SET 
            status = 'sent',
            "clientName" = $1,
            company = $2,
            city = $3,
            phone = $4,
            email = $5,
            "directionId" = $6,
            "projectTitle" = $7,
            "mainRequestText" = $8,
            "selectedFunctions" = $9,
            pricing = $10,
            attachments = $11,
            "costCalculation" = $12,
            "calculatorParams" = $13,
            "updatedAt" = $14
           WHERE token = $15`
        : `UPDATE projects SET 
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
            costCalculation = ?,
            calculatorParams = ?,
            updatedAt = ?
           WHERE token = ?`;
      
      const params = USE_POSTGRES
        ? [
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            now,
            token,
          ]
        : [
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            now,
            token,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(...params);
      } else {
        await db.prepare(updateQuery).run(...params);
      }
    } else {
      // Создаем новый проект со статусом 'sent'
      const projectId = uuidv4();
      const insertQuery = USE_POSTGRES
        ? `INSERT INTO projects (id, token, status, "clientName", company, city, phone, email, "directionId", "projectTitle", "mainRequestText", "selectedFunctions", pricing, attachments, "costCalculation", "calculatorParams", "createdAt", "updatedAt")
           VALUES ($1, $2, 'sent', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`
        : `INSERT INTO projects (id, token, status, clientName, company, city, phone, email, directionId, projectTitle, mainRequestText, selectedFunctions, pricing, attachments, costCalculation, calculatorParams, createdAt, updatedAt)
           VALUES (?, ?, 'sent', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      
      const params = USE_POSTGRES
        ? [
            projectId,
            token,
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            project.createdAt || now,
            now,
          ]
        : [
            projectId,
            token,
            project.clientName || null,
            project.company || null,
            project.city || null,
            project.phone || null,
            project.email || null,
            project.directionId || null,
            project.projectTitle || null,
            project.mainRequestText || null,
            project.selectedFunctions ? JSON.stringify(project.selectedFunctions) : '[]',
            project.pricing ? JSON.stringify(project.pricing) : null,
            project.attachments ? JSON.stringify(project.attachments) : JSON.stringify({ files: [], links: [], history: [] }),
            project.costCalculation ? JSON.stringify(project.costCalculation) : null,
            project.calculatorParams ? JSON.stringify(project.calculatorParams) : null,
            project.createdAt || now,
            now,
          ];
      
      if (USE_POSTGRES) {
        await db.prepare(insertQuery).run(...params);
      } else {
        await db.prepare(insertQuery).run(...params);
      }
    }
    
    // Возвращаем обновленный проект
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(token)
      : await db.prepare(getQuery).get([token]);
    
    const result = {
      id: row.id,
      token: row.token,
      status: row.status,
      clientName: row.clientName,
      company: row.company,
      city: row.city,
      phone: row.phone,
      email: row.email,
      directionId: row.directionId,
      projectTitle: row.projectTitle,
      mainRequestText: row.mainRequestText,
      selectedFunctions: row.selectedFunctions ? JSON.parse(row.selectedFunctions) : [],
      selectedPackageId: row.selectedPackageId || null,
      pricing: row.pricing ? JSON.parse(row.pricing) : null,
      attachments: row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] },
      costCalculation: row.costCalculation ? JSON.parse(row.costCalculation) : null,
      calculatorParams: row.calculatorParams ? JSON.parse(row.calculatorParams) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
    
    res.json(result);
  } catch (error) {
    console.error('Ошибка отправки проекта:', error);
    res.status(500).json({ error: 'Ошибка отправки проекта', details: error.message });
  }
});

// POST /api/projects/:token/add-attachments - Добавить файлы/ссылки к проекту
app.post('/api/projects/:token/add-attachments', upload.array('files'), async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token } = req.params;
    const { links } = req.body;
    
    // Получаем текущий проект
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(token)
      : await db.prepare(getQuery).get([token]);
    
    if (!row) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    
    const currentAttachments = row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] };
    
    // Добавляем файлы
    const newFiles = (req.files || []).map(file => ({
      id: uuidv4(),
      name: file.originalname,
      url: `/api/uploads/${file.filename}`,
      size: file.size,
      type: file.mimetype,
      uploadedAt: new Date().toISOString(),
    }));
    
    // Добавляем ссылки
    const newLinks = links ? (typeof links === 'string' ? JSON.parse(links) : links) : [];
    const parsedLinks = Array.isArray(newLinks) ? newLinks.map(link => ({
      id: uuidv4(),
      url: typeof link === 'string' ? link : link.url,
      title: typeof link === 'string' ? '' : (link.title || ''),
      addedAt: new Date().toISOString(),
    })) : [];
    
    // Обновляем attachments
    const updatedAttachments = {
      files: [...currentAttachments.files, ...newFiles],
      links: [...currentAttachments.links, ...parsedLinks],
      history: [
        ...(currentAttachments.history || []),
        ...newFiles.map(f => ({ type: 'file', ...f, author: 'client' })),
        ...parsedLinks.map(l => ({ type: 'link', ...l, author: 'client' })),
      ],
    };
    
    // Обновляем проект
    const now = new Date().toISOString();
    const updateQuery = USE_POSTGRES
      ? `UPDATE projects SET attachments = $1, "updatedAt" = $2 WHERE token = $3`
      : `UPDATE projects SET attachments = ?, updatedAt = ? WHERE token = ?`;
    
    const params = USE_POSTGRES
      ? [JSON.stringify(updatedAttachments), now, token]
      : [JSON.stringify(updatedAttachments), now, token];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    res.json(updatedAttachments);
  } catch (error) {
    console.error('Ошибка добавления файлов:', error);
    res.status(500).json({ error: 'Ошибка добавления файлов', details: error.message });
  }
});

// DELETE /api/projects/:token/attachments/:attachmentId - Удалить файл/ссылку из проекта
app.delete('/api/projects/:token/attachments/:attachmentId', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { token, attachmentId } = req.params;
    
    // Получаем текущий проект
    const getQuery = USE_POSTGRES
      ? 'SELECT * FROM projects WHERE token = $1'
      : 'SELECT * FROM projects WHERE token = ?';
    
    const row = USE_POSTGRES
      ? await db.prepare(getQuery).get(token)
      : await db.prepare(getQuery).get([token]);
    
    if (!row) {
      return res.status(404).json({ error: 'Проект не найден' });
    }
    
    const currentAttachments = row.attachments ? JSON.parse(row.attachments) : { files: [], links: [], history: [] };
    
    // Удаляем файл или ссылку
    currentAttachments.files = currentAttachments.files.filter(f => f.id !== attachmentId);
    currentAttachments.links = currentAttachments.links.filter(l => l.id !== attachmentId);
    
    // Обновляем проект
    const now = new Date().toISOString();
    const updateQuery = USE_POSTGRES
      ? `UPDATE projects SET attachments = $1, "updatedAt" = $2 WHERE token = $3`
      : `UPDATE projects SET attachments = ?, updatedAt = ? WHERE token = ?`;
    
    const params = USE_POSTGRES
      ? [JSON.stringify(currentAttachments), now, token]
      : [JSON.stringify(currentAttachments), now, token];
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(...params);
    }
    
    res.json(currentAttachments);
  } catch (error) {
    console.error('Ошибка удаления файла:', error);
    res.status(500).json({ error: 'Ошибка удаления файла', details: error.message });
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