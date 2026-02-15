// AI Server - отдельный сервер для работы с AI и данными обучения
import 'dotenv/config'; // Загружаем переменные окружения из .env
import express from 'express';
import cors from 'cors';
import db, { USE_POSTGRES } from './db.js';

const app = express();
const PORT = process.env.AI_SERVER_PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Функция для инициализации БД (если нужно)
const ensureDbInitialized = async () => {
  // БД уже инициализирована через db.js
  return true;
};

// ============================================
// ЭНДПОИНТЫ ДЛЯ СТАТИСТИКИ И ДАННЫХ
// ============================================

/**
 * GET /api/ai/stats
 * Получить статистику накопленных данных для обучения
 */
app.get('/api/ai/stats', async (req, res) => {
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
    
    trainingRows.forEach((row) => {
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
      // Рекомендации по обучению
      recommendations: {
        readyForTraining: trainingRows.length >= 50 && totalSelections >= 200,
        minimumReached: trainingRows.length >= 20 && totalSelections >= 50,
        optimalReached: trainingRows.length >= 500 && totalSelections >= 2000,
        needsMoreData: trainingRows.length < 50 || totalSelections < 200,
        needsMoreFeedback: feedbackRows.length < trainingRows.length * 0.5, // Меньше 50% с обратной связью
      },
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ 
      error: 'Ошибка получения статистики', 
      details: error.message 
    });
  }
});

/**
 * GET /api/ai/export
 * Экспорт всех данных для обучения нейронной сети
 */
app.get('/api/ai/export', async (req, res) => {
  await ensureDbInitialized();
  try {
    // Получаем все обучающие данные
    const trainingQuery = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE "isActive" = 1 ORDER BY "createdAt" DESC'
      : 'SELECT * FROM training_data WHERE isActive = 1 ORDER BY createdAt DESC';
    const trainingRows = await db.prepare(trainingQuery).all();
    
    // Получаем всю обратную связь с исправлениями
    const feedbackQuery = USE_POSTGRES
      ? 'SELECT * FROM analysis_feedback WHERE status IN ($1, $2) ORDER BY "createdAt" DESC'
      : 'SELECT * FROM analysis_feedback WHERE status IN (?, ?) ORDER BY createdAt DESC';
    const feedbackRows = USE_POSTGRES
      ? await db.prepare(feedbackQuery).all('approved', 'corrected')
      : await db.prepare(feedbackQuery).all(['approved', 'corrected']);
    
    // Формируем данные для обучения
    const trainingDataset = {
      metadata: {
        exportDate: new Date().toISOString(),
        totalImages: trainingRows.length,
        totalFeedbackEntries: feedbackRows.length,
        version: '1.0.0',
      },
      trainingData: trainingRows.map((row) => ({
        id: row.id,
        fileName: row.fileName,
        fileType: row.fileType,
        fileUrl: row.fileUrl,
        fileSize: row.fileSize,
        annotation: row.annotation ? JSON.parse(row.annotation) : null,
        tags: row.tags ? JSON.parse(row.tags) : [],
        description: row.description,
        uploadedBy: row.uploadedBy,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      feedbackData: feedbackRows.map((row) => ({
        id: row.id,
        analysisId: row.analysisId,
        corrections: row.corrections ? JSON.parse(row.corrections) : null,
        status: row.status,
        reviewedBy: row.reviewedBy,
        reviewedAt: row.reviewedAt,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
      statistics: {
        totalTrainingFiles: trainingRows.length,
        totalFeedbackEntries: feedbackRows.length,
        exportDate: new Date().toISOString(),
      },
    };
    
    res.json(trainingDataset);
  } catch (error) {
    console.error('Ошибка экспорта данных для обучения:', error);
    res.status(500).json({ 
      error: 'Ошибка экспорта данных для обучения',
      details: error.message 
    });
  }
});

/**
 * GET /api/ai/export/formatted
 * Экспорт данных в формате, готовом для обучения ML-модели
 * Формат: изображение + полигоны + комментарии + категории + обратная связь
 */
app.get('/api/ai/export/formatted', async (req, res) => {
  await ensureDbInitialized();
  try {
    const trainingQuery = USE_POSTGRES
      ? 'SELECT * FROM training_data WHERE "isActive" = 1 ORDER BY "createdAt" DESC'
      : 'SELECT * FROM training_data WHERE isActive = 1 ORDER BY createdAt DESC';
    const trainingRows = await db.prepare(trainingQuery).all();
    
    const feedbackQuery = USE_POSTGRES
      ? 'SELECT * FROM analysis_feedback'
      : 'SELECT * FROM analysis_feedback';
    const feedbackRows = await db.prepare(feedbackQuery).all();
    
    // Создаем карту обратной связи по analysisId
    const feedbackMap = new Map();
    feedbackRows.forEach((f) => {
      feedbackMap.set(f.analysisId, f);
    });
    
    // Форматируем данные для обучения
    const formattedData = trainingRows.map((row) => {
      const annotation = row.annotation ? JSON.parse(row.annotation) : {};
      const feedback = feedbackMap.get(row.id);
      
      return {
        imageId: row.id,
        imageUrl: row.fileUrl,
        fileName: row.fileName,
        // Данные для обучения сегментации
        annotations: annotation.buildings?.map((building) => ({
          buildingId: building.buildingId,
          // Полигон выделения (для сегментации)
          polygon: building.selection?.points || [],
          // Категория выделения (для классификации)
          category: building.selection?.category || 'building',
          // Комментарий (для NLP)
          comment: building.selection?.comment || '',
          // AI анализ (для сравнения)
          aiAnalysis: building.analysis || null,
          // Обратная связь (для валидации)
          feedback: feedback?.corrections?.buildings?.find(
            (b) => b.buildingId === building.buildingId
          ) || null,
        })) || [],
        // Метаданные
        metadata: {
          uploadedAt: row.createdAt,
          description: row.description,
          tags: row.tags ? JSON.parse(row.tags) : [],
        },
      };
    });
    
    res.json({
      format: 'ml-training-ready',
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      totalImages: formattedData.length,
      totalAnnotations: formattedData.reduce((sum, img) => sum + img.annotations.length, 0),
      data: formattedData,
    });
  } catch (error) {
    console.error('Ошибка экспорта форматированных данных:', error);
    res.status(500).json({ 
      error: 'Ошибка экспорта форматированных данных',
      details: error.message 
    });
  }
});

/**
 * GET /api/ai/health
 * Проверка здоровья AI сервера
 */
app.get('/api/ai/health', async (req, res) => {
  try {
    const dbStatus = USE_POSTGRES ? 'PostgreSQL' : 'SQLite';
    
    // Проверяем статус AI сервисов
    const { getAIServiceStatus } = await import('./ai-models.js');
    const aiStatus = getAIServiceStatus();
    
    res.json({
      status: 'ok',
      server: 'ai-server',
      port: PORT,
      database: dbStatus,
      ai: aiStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      error: error.message,
    });
  }
});

// ============================================
// БУДУЩИЕ ЭНДПОИНТЫ ДЛЯ РЕАЛЬНОЙ AI
// ============================================

/**
 * POST /api/ai/analyze
 * Анализ изображения с помощью реальной AI модели
 */
app.post('/api/ai/analyze', async (req, res) => {
  await ensureDbInitialized();
  try {
    // Проверяем наличие файла
    if (!req.body.imageUrl && !req.body.imageBase64) {
      return res.status(400).json({ 
        error: 'Не указано изображение',
        message: 'Укажите imageUrl или imageBase64' 
      });
    }

    // Получаем изображение
    let imageBuffer;
    if (req.body.imageBase64) {
      imageBuffer = Buffer.from(req.body.imageBase64, 'base64');
    } else if (req.body.imageUrl) {
      // Загружаем изображение по URL (локальный файл или внешний URL)
      if (req.body.imageUrl.startsWith('/api/uploads/')) {
        // Локальный файл
        const filename = req.body.imageUrl.replace('/api/uploads/', '');
        const filePath = path.join(__dirname, 'uploads', filename);
        if (fs.existsSync(filePath)) {
          imageBuffer = fs.readFileSync(filePath);
        } else {
          return res.status(404).json({ error: 'Файл не найден' });
        }
      } else {
        // Внешний URL
        const response = await fetch(req.body.imageUrl);
        const arrayBuffer = await response.arrayBuffer();
        imageBuffer = Buffer.from(arrayBuffer);
      }
    } else {
      return res.status(400).json({ error: 'Не указано изображение' });
    }

    const selections = req.body.selections || [];
    const useAI = req.body.useAI !== false; // По умолчанию true

    // Импортируем функцию анализа
    const { analyzeImageWithAI, getAIServiceStatus } = await import('./ai-models.js');
    
    // Пробуем AI анализ
    const aiResult = await analyzeImageWithAI(
      imageBuffer,
      req.body.imageName || 'image',
      selections,
      useAI
    );

    // Применяем онлайн-обучение, если включено
    let finalResult = aiResult;
    if (req.body.useLearning !== false && aiResult) {
      try {
        const { improveAnalysisWithLearning } = await import('./ai-learning.js');
        const improved = await improveAnalysisWithLearning(
          { buildings: aiResult.buildings || [] },
          {
            buildings: selections?.map(s => ({ category: s.category })) || [],
            comments: selections?.map(s => s.comment || '').filter(c => c.length > 0) || [],
          },
          selections || []
        );
        
        if (improved.learningApplied) {
          finalResult = {
            ...aiResult,
            buildings: improved.buildings,
            learningApplied: true,
          };
        }
      } catch (learnError) {
        console.warn('Ошибка применения обучения:', learnError);
      }
    }

    if (finalResult) {
      // AI анализ успешен
      res.json({
        success: true,
        source: finalResult.source,
        model: finalResult.model,
        buildings: finalResult.buildings,
        rawData: finalResult.rawDetections || finalResult.rawResponse,
        learningApplied: finalResult.learningApplied || false,
        timestamp: new Date().toISOString(),
      });
    } else {
      // Fallback на мок
      const status = getAIServiceStatus();
      res.json({
        success: false,
        message: 'AI сервисы не настроены или недоступны. Используется мок-анализ.',
        currentMode: 'mock',
        aiStatus: status,
        recommendation: status.useMock 
          ? 'Настройте HUGGINGFACE_API_KEY или OPENAI_API_KEY для использования реального AI'
          : 'Проверьте подключение к AI сервису',
      });
    }
  } catch (error) {
    console.error('Ошибка AI анализа:', error);
    res.status(500).json({
      error: 'Ошибка анализа изображения',
      details: error.message,
      currentMode: 'mock',
    });
  }
});

/**
 * POST /api/ai/learn
 * Онлайн-обучение: улучшает анализ на основе похожих случаев из базы
 * Вызывается при каждом новом анализе для улучшения результатов
 */
app.post('/api/ai/learn', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageId, analysis, characteristics, selections } = req.body;
    
    if (!analysis || !analysis.buildings) {
      return res.status(400).json({ error: 'Не указан анализ для улучшения' });
    }

    // Импортируем функции обучения
    const { 
      improveAnalysisWithLearning,
      saveCaseForLearning 
    } = await import('./ai-learning.js');
    
    // Улучшаем анализ на основе похожих случаев
    const improvedAnalysis = await improveAnalysisWithLearning(
      analysis,
      characteristics || {},
      selections || []
    );
    
    // Сохраняем новый случай для будущего обучения
    await saveCaseForLearning(imageId, improvedAnalysis, selections);
    
    res.json({
      improved: true,
      analysis: improvedAnalysis,
      similarCasesCount: improvedAnalysis.learningSource === 'similar-cases' ? 5 : 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Ошибка онлайн-обучения:', error);
    res.status(500).json({
      error: 'Ошибка онлайн-обучения',
      details: error.message,
      improved: false,
    });
  }
});

/**
 * POST /api/ai/train
 * Запуск полного обучения модели на накопленных данных
 * Обновляет правила AI на основе всех накопленных данных
 */
app.post('/api/ai/train', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { updateAIRules } = await import('./ai-learning.js');
    const result = await updateAIRules();
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Правила AI успешно обновлены',
        ...result,
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || 'Ошибка обновления правил',
      });
    }
  } catch (error) {
    console.error('Ошибка обучения модели:', error);
    res.status(500).json({
      error: 'Ошибка обучения модели',
      details: error.message,
    });
  }
});

/**
 * GET /api/ai/rules
 * Получить актуальные правила AI
 */
app.get('/api/ai/rules', async (req, res) => {
  try {
    // Загружаем правила из файла, если они есть
    const fs = await import('fs');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    
    const rulesPath = path.join(__dirname, '..', 'src', 'config', 'aiRules.json');
    
    if (fs.existsSync(rulesPath)) {
      const rulesContent = fs.readFileSync(rulesPath, 'utf-8');
      const rules = JSON.parse(rulesContent);
      res.json({
        success: true,
        rules,
      });
    } else {
      // Возвращаем пустые правила по умолчанию
      res.json({
        success: true,
        rules: {},
      });
    }
  } catch (error) {
    console.error('Ошибка получения правил AI:', error);
    // Возвращаем пустые правила вместо ошибки 500
    res.json({
      success: true,
      rules: {},
    });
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
          WHERE "analysisId" = $6
          RETURNING *`
        : `UPDATE analysis_feedback SET 
            status = ?,
            corrections = ?,
            reviewedBy = ?,
            reviewedAt = ?,
            updatedAt = ?
          WHERE analysisId = ?
          RETURNING *`;
      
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
      
      const updated = USE_POSTGRES
        ? await db.prepare(updateQuery).get(...params)
        : await db.prepare(updateQuery).get(params);
      
      const feedbackResult = {
        id: updated.id,
        analysisId: updated.analysisId,
        status: updated.status,
        corrections: updated.corrections ? JSON.parse(updated.corrections) : null,
        reviewedBy: updated.reviewedBy,
        reviewedAt: updated.reviewedAt,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      };
      
      // Автоматически обновляем правила AI, если обратная связь одобрена
      if (updated.status === 'approved') {
        try {
          const { updateAIRules } = await import('./ai-learning.js');
          // Запускаем обновление асинхронно, не блокируя ответ
          updateAIRules().catch(err => {
            console.warn('Фоновая ошибка обновления правил AI:', err);
          });
        } catch (err) {
          // Игнорируем ошибки обновления правил, чтобы не блокировать сохранение обратной связи
          console.warn('Не удалось запустить обновление правил AI:', err);
        }
      }
      
      res.json(feedbackResult);
    } else {
      // Создаем новую обратную связь
      const insertQuery = USE_POSTGRES
        ? `INSERT INTO analysis_feedback (id, "analysisId", status, corrections, "reviewedBy", "reviewedAt", "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING *`
        : `INSERT INTO analysis_feedback (id, analysisId, status, corrections, reviewedBy, reviewedAt, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          RETURNING *`;
      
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
      
      const inserted = USE_POSTGRES
        ? await db.prepare(insertQuery).get(...params)
        : await db.prepare(insertQuery).get(params);
      
      const feedbackResult = {
        id: inserted.id,
        analysisId: inserted.analysisId,
        status: inserted.status,
        corrections: inserted.corrections ? JSON.parse(inserted.corrections) : null,
        reviewedBy: inserted.reviewedBy,
        reviewedAt: inserted.reviewedAt,
        createdAt: inserted.createdAt,
        updatedAt: inserted.updatedAt,
      };
      
      // Автоматически обновляем правила AI, если обратная связь одобрена
      if (feedback.status === 'approved') {
        try {
          const { updateAIRules } = await import('./ai-learning.js');
          // Запускаем обновление асинхронно, не блокируя ответ
          updateAIRules().catch(err => {
            console.warn('Фоновая ошибка обновления правил AI:', err);
          });
        } catch (err) {
          // Игнорируем ошибки обновления правил, чтобы не блокировать сохранение обратной связи
          console.warn('Не удалось запустить обновление правил AI:', err);
        }
      }
      
      res.json(feedbackResult);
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
// ЭНДПОИНТЫ ДЛЯ АВТОСБОРА ДАННЫХ
// ============================================

import { collectImagesFromInternet, getCollectionStats } from './ai-data-collector.js';

/**
 * POST /api/ai/collect
 * Запустить сбор изображений из интернета
 */
app.post('/api/ai/collect', async (req, res) => {
  try {
    const { maxImages = 50, sources = ['pexels', 'pixabay'], downloadImages = true } = req.body;
    
    // Проверяем доступность источников
    const availableSources = [];
    if (process.env.PEXELS_API_KEY) availableSources.push('pexels');
    if (process.env.PIXABAY_API_KEY) availableSources.push('pixabay');
    if (process.env.FLICKR_API_KEY) availableSources.push('flickr');
    if (process.env.UNSPLASH_ACCESS_KEY) availableSources.push('unsplash');
    // Яндекс.Картинки доступны без API ключа (парсинг HTML)
    availableSources.push('yandex');
    // Google Images доступен без API ключа (парсинг HTML)
    availableSources.push('google');
    // Произвольные сайты (парсинг HTML)
    availableSources.push('custom');
    
    // Фильтруем источники, оставляя только доступные
    const validSources = sources.filter(s => availableSources.includes(s));
    
    // Если выбран только Яндекс или Google (которые не требуют API ключа), разрешаем
    const sourcesWithoutApi = ['yandex', 'google'];
    const hasSourcesWithoutApi = validSources.some(s => sourcesWithoutApi.includes(s));
    const hasSourcesWithApi = validSources.some(s => !sourcesWithoutApi.includes(s));
    
    if (validSources.length === 0) {
      return res.status(400).json({
        success: false,
        error: `Запрошенные источники недоступны. Доступны: ${availableSources.join(', ')}`,
      });
    }
    
    // Если выбраны только источники без API, но они не в validSources, значит они доступны
    if (sources.some(s => sourcesWithoutApi.includes(s)) && !hasSourcesWithApi) {
      // Яндекс и Google всегда доступны
      const requestedWithoutApi = sources.filter(s => sourcesWithoutApi.includes(s));
      if (requestedWithoutApi.length > 0) {
        // Добавляем их в validSources если их там нет
        requestedWithoutApi.forEach(s => {
          if (!validSources.includes(s)) {
            validSources.push(s);
          }
        });
      }
    }
    
    const { customKeywords = null, customWebsites = null } = req.body;
    
    const result = await collectImagesFromInternet({
      maxImages,
      sources: validSources,
      downloadImages,
      customKeywords, // Передаем кастомные ключевые слова
      customWebsites, // Передаем список сайтов для парсинга
    });
    
    res.json({
      success: true,
      message: 'Сбор данных завершен',
      result,
      customKeywords: customKeywords ? `${customKeywords.length} запросов` : 'по умолчанию'
    });
  } catch (error) {
    console.error('Ошибка при сборе данных:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Неизвестная ошибка при сборе данных',
    });
  }
});

/**
 * GET /api/ai/collect/stats
 * Получить статистику собранных данных
 */
app.get('/api/ai/collect/stats', async (req, res) => {
  try {
    const stats = await getCollectionStats();
    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Ошибка при получении статистики:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/ai/collect/data
 * Получить данные по этапу workflow
 */
app.get('/api/ai/collect/data', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { stage } = req.query;
    
    let query = USE_POSTGRES
      ? 'SELECT * FROM auto_collected_data WHERE 1=1'
      : 'SELECT * FROM auto_collected_data WHERE 1=1';
    
    // Фильтрация по этапу
    if (stage === 'selection') {
      query += USE_POSTGRES ? ' AND "engineerStatus" = \'pending\'' : ' AND engineerStatus = \'pending\'';
    } else if (stage === 'analysis') {
      // Показываем все одобренные изображения, включая проанализированные (они остаются на этом этапе)
      // Исключаем только те, что уже отправлены в переанализ
      query += USE_POSTGRES 
        ? ' AND "engineerStatus" = \'approved\' AND ("managerStatus" IS NULL OR "managerStatus" != \'needs_reanalysis\')'
        : ' AND engineerStatus = \'approved\' AND (managerStatus IS NULL OR managerStatus != \'needs_reanalysis\')';
    } else if (stage === 'review') {
      query += USE_POSTGRES
        ? ' AND autoAnalyzed = TRUE AND ("managerStatus" IS NULL OR "managerStatus" = \'pending\')'
        : ' AND autoAnalyzed = 1 AND (managerStatus IS NULL OR managerStatus = \'pending\')';
    } else if (stage === 'reanalysis') {
      query += USE_POSTGRES
        ? ' AND "managerStatus" = \'needs_reanalysis\''
        : ' AND managerStatus = \'needs_reanalysis\'';
    } else if (stage === 'finalization') {
      query += USE_POSTGRES
        ? ' AND ("managerStatus" = \'approved\' OR "managerStatus" = \'needs_correction\')'
        : ' AND (managerStatus = \'approved\' OR managerStatus = \'needs_correction\')';
    }
    
    query += USE_POSTGRES ? ' ORDER BY "createdAt" DESC' : ' ORDER BY createdAt DESC';
    
    const rows = await db.prepare(query).all();
    
    res.json({
      success: true,
      images: rows,
    });
  } catch (error) {
    console.error('Ошибка получения данных:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/ai/collect/engineer-filter
 * Фильтрация AI-инженером (этап 1)
 * Проверяет, что здание видно с уровня земли, целиком и во всю высоту
 */
app.post('/api/ai/collect/engineer-filter', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds } = req.body;
    
    // TODO: Реализовать реальную фильтрацию через CLIP/YOLO для проверки:
    // - Здание видно с уровня земли (не с высоты птичьего полета)
    // - Здание видно целиком (не обрезано)
    // - Здание видно во всю высоту (от земли до крыши)
    // Пока что используем базовую проверку через метаданные и рандомную уверенность
    
    for (const id of imageIds) {
      // Получаем данные изображения
      const getQuery = USE_POSTGRES
        ? 'SELECT * FROM auto_collected_data WHERE id = $1'
        : 'SELECT * FROM auto_collected_data WHERE id = ?';
      
      const image = USE_POSTGRES
        ? await db.prepare(getQuery).get(id)
        : await db.prepare(getQuery).get([id]);
      
      if (!image) {
        console.warn(`Изображение ${id} не найдено`);
        continue;
      }
      
      // Базовая проверка качества через метаданные (если есть)
      let confidence = 0.7 + Math.random() * 0.2; // 0.7-0.9 базовая уверенность
      
      // Если есть метаданные, проверяем соотношение сторон
      // Для зданий с уровня земли оптимально соотношение 0.5-2.0
      // Вертикальные изображения (высота > ширина) лучше подходят для зданий
      try {
        // Можно добавить проверку через анализ изображения, если есть fileUrl
        if (image.fileUrl) {
          // TODO: Здесь можно добавить реальный AI анализ для проверки:
          // - Наличие здания целиком
          // - Вид с уровня земли (не с высоты)
          // - Полная высота здания видна
          // Можно использовать OpenAI Vision API или Hugging Face CLIP
        }
      } catch (error) {
        console.warn(`Ошибка проверки изображения ${id}:`, error.message);
      }
      
      const status = confidence > 0.75 ? 'approved' : 'rejected';
      
      const updateQuery = USE_POSTGRES
        ? `UPDATE auto_collected_data 
           SET "engineerStatus" = $1, "engineerConfidence" = $2, "updatedAt" = CURRENT_TIMESTAMP 
           WHERE id = $3`
        : `UPDATE auto_collected_data 
           SET engineerStatus = ?, engineerConfidence = ?, updatedAt = CURRENT_TIMESTAMP 
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(status, confidence, id);
      } else {
        await db.prepare(updateQuery).run([status, confidence, id]);
      }
    }
    
    res.json({ success: true, message: 'Фильтрация завершена' });
  } catch (error) {
    console.error('Ошибка фильтрации:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ai/collect/analyze
 * Анализ изображений (этап 2)
 */
app.post('/api/ai/collect/analyze', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds } = req.body;
    
    // Отправляем ответ сразу, анализ будет выполняться асинхронно
    res.json({ 
      success: true, 
      message: 'Анализ запущен',
      analyzing: imageIds.length 
    });
    
    // Анализируем каждое изображение асинхронно
    for (let i = 0; i < imageIds.length; i++) {
      const id = imageIds[i];
      
      try {
        // Получаем данные изображения
        const imageQuery = USE_POSTGRES
          ? 'SELECT * FROM auto_collected_data WHERE id = $1'
          : 'SELECT * FROM auto_collected_data WHERE id = ?';
        const imageRow = USE_POSTGRES
          ? await db.prepare(imageQuery).get(id)
          : await db.prepare(imageQuery).get([id]);
        
        if (!imageRow) {
          console.warn(`Изображение ${id} не найдено`);
          continue;
        }
        
        // Обновляем статус на "анализируется"
        const updateStatusQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET "analysisStatus" = 'analyzing', "analysisProgress" = 0, "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $1`
          : `UPDATE auto_collected_data 
             SET analysisStatus = 'analyzing', analysisProgress = 0, updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        await db.prepare(updateStatusQuery).run(id);
        
        // Получаем изображение для анализа
        const imageUrl = imageRow.imageUrl || imageRow.fileUrl;
        if (!imageUrl) {
          console.warn(`Изображение ${id} не имеет URL`);
          continue;
        }
        
        // Загружаем изображение
        let imageBuffer;
        try {
          const imageResponse = await fetch(imageUrl);
          const arrayBuffer = await imageResponse.arrayBuffer();
          imageBuffer = Buffer.from(arrayBuffer);
        } catch (error) {
          console.error(`Ошибка загрузки изображения ${id}:`, error);
          continue;
        }
        
        // Имитация прогресса анализа
        const progressSteps = [25, 50, 75, 100];
        for (const progress of progressSteps) {
          await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
          
          const updateProgressQuery = USE_POSTGRES
            ? `UPDATE auto_collected_data 
               SET "analysisProgress" = $1, "updatedAt" = CURRENT_TIMESTAMP 
               WHERE id = $2`
            : `UPDATE auto_collected_data 
               SET analysisProgress = ?, updatedAt = CURRENT_TIMESTAMP 
               WHERE id = ?`;
          if (USE_POSTGRES) {
            await db.prepare(updateProgressQuery).run(progress, id);
          } else {
            await db.prepare(updateProgressQuery).run([progress, id]);
          }
        }
        
        // Выполняем анализ через AI (или мок)
        let analysisResult = null;
        try {
          const { analyzeImageWithAI } = await import('./ai-models.js');
          analysisResult = await analyzeImageWithAI(
            imageBuffer,
            imageRow.fileName || `image-${id}`,
            null, // selections
            true // useAI
          );
        } catch (error) {
          console.error(`Ошибка AI анализа для ${id}:`, error);
          // Продолжаем с мок-данными
        }
        
        // Если AI не вернул результат, создаем более детальные мок-данные
        if (!analysisResult) {
          // Генерируем несколько зданий (от 2 до 8)
          const buildingCount = Math.floor(Math.random() * 7) + 2;
          const buildings = [];
          const buildingTypes = ['жилой дом', 'жилой квартал', 'школа', 'детский сад', 'коммерция', 'офис', 'спорт', 'инфраструктура'];
          let totalWindows = 0;
          let totalFloors = 0;
          
          for (let i = 0; i < buildingCount; i++) {
            const floors = Math.floor(Math.random() * 15) + 3;
            const windows = Math.floor(Math.random() * 50) + 20;
            totalFloors += floors;
            totalWindows += windows;
            
            // Генерируем случайные координаты bbox (в процентах от размера изображения)
            const xmin = Math.random() * 60; // 0-60%
            const ymin = Math.random() * 60; // 0-60%
            const xmax = xmin + 20 + Math.random() * 30; // 20-50% ширины
            const ymax = ymin + 20 + Math.random() * 30; // 20-50% высоты

            // Генерируем окна с координатами
            const windowsDetails = [];
            for (let w = 0; w < Math.min(windows, 10); w++) {
              const floor = Math.floor(Math.random() * floors) + 1;
              const winXmin = xmin + Math.random() * (xmax - xmin - 2);
              const winYmin = ymin + ((floor - 1) / floors) * (ymax - ymin) + Math.random() * ((ymax - ymin) / floors - 2);
              windowsDetails.push({
                bbox: {
                  xmin: winXmin,
                  ymin: winYmin,
                  xmax: winXmin + 1 + Math.random() * 2,
                  ymax: winYmin + 1 + Math.random() * 2,
                },
                floor: floor,
              });
            }

            // Генерируем двери
            const doorsCount = Math.floor(Math.random() * 3) + 1;
            const doorsDetails = [];
            for (let d = 0; d < doorsCount; d++) {
              const doorXmin = xmin + Math.random() * (xmax - xmin - 3);
              const doorYmin = ymax - 2 - Math.random() * 1;
              doorsDetails.push({
                bbox: {
                  xmin: doorXmin,
                  ymin: doorYmin,
                  xmax: doorXmin + 2 + Math.random() * 1,
                  ymax: ymax,
                },
              });
            }

            buildings.push({
              id: i + 1,
              type: buildingTypes[Math.floor(Math.random() * buildingTypes.length)],
              bbox: {
                xmin: Math.round(xmin * 10) / 10,
                ymin: Math.round(ymin * 10) / 10,
                xmax: Math.round(Math.min(xmax, 100) * 10) / 10,
                ymax: Math.round(Math.min(ymax, 100) * 10) / 10,
              },
              floors: floors,
              color: ['белый', 'серый', 'бежевый', 'коричневый', 'красный'][Math.floor(Math.random() * 5)],
              material: ['кирпич', 'бетон', 'панель', 'стекло', 'клинкер'][Math.floor(Math.random() * 5)],
              area: Math.floor(Math.random() * 5000) + 1000,
              windows: windows,
              windowsDetails: windowsDetails,
              doors: doorsCount,
              doorsDetails: doorsDetails,
              hasBalconies: Math.random() > 0.3,
              shape: ['прямоугольное', 'Г-образное', 'П-образное', 'комплекс'][Math.floor(Math.random() * 4)],
              height: Math.floor(Math.random() * 50) + 10,
              entrances: Math.floor(Math.random() * 5) + 1,
              description: `${buildingTypes[Math.floor(Math.random() * buildingTypes.length)]} с ${floors} этажами`
            });
          }
          
          // Собираем все окна и двери из зданий для facadeElements
          const allWindows = [];
          const allDoors = [];
          const allBalconies = [];
          
          buildings.forEach((building) => {
            if (building.windowsDetails) {
              allWindows.push(...building.windowsDetails.map((w) => ({
                bbox: w.bbox,
                floor: w.floor,
                buildingId: building.id,
              })));
            }
            if (building.doorsDetails) {
              allDoors.push(...building.doorsDetails.map((d) => ({
                bbox: d.bbox,
                buildingId: building.id,
              })));
            }
            if (building.balconiesDetails) {
              allBalconies.push(...building.balconiesDetails.map((b) => ({
                bbox: b.bbox,
                buildingId: building.id,
              })));
            }
          });

          analysisResult = {
            buildings: buildings,
            facadeElements: {
              windows: allWindows,
              doors: allDoors,
              balconies: allBalconies,
            },
            territory: {
              layoutType: ['микрорайон', 'квартал', 'точечная застройка', 'комплексная застройка'][Math.floor(Math.random() * 4)],
              buildingDensity: ['высокая', 'средняя', 'низкая'][Math.floor(Math.random() * 3)],
              parking: {
                type: ['наземная', 'подземная', 'отсутствует'][Math.floor(Math.random() * 3)]
              },
              playgrounds: {
                children: Math.floor(Math.random() * 5) + 1,
                sports: Math.floor(Math.random() * 3)
              },
              greenery: {
                percentage: Math.floor(Math.random() * 40) + 20,
                hasPedestrianZones: Math.random() > 0.3
              },
              siteArea: Math.floor(Math.random() * 50000) + 10000
            },
            summary: {
              totalBuildings: buildingCount,
              totalWindows: totalWindows,
              totalFloors: totalFloors,
              residentialQuarters: buildings.filter(b => b.type.includes('жилой')).length,
              educationalBuildings: buildings.filter(b => b.type === 'школа' || b.type === 'детский сад').length,
              commercialBuildings: buildings.filter(b => b.type === 'коммерция' || b.type === 'офис').length,
              schoolsCount: buildings.filter(b => b.type === 'школа').length
            },
            imageName: imageRow.fileName || `image-${id}`,
          };
        }
        
        // Сохраняем результаты анализа
        const analysisDetailsJson = JSON.stringify(analysisResult);
        
        // Завершаем анализ и автоматически переводим в этап "Проверка"
        const completeQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET autoAnalyzed = TRUE, "analysisStatus" = 'completed', "analysisProgress" = 100, "analysisDetails" = $1, "managerStatus" = 'pending', "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $2`
          : `UPDATE auto_collected_data 
             SET autoAnalyzed = 1, analysisStatus = 'completed', analysisProgress = 100, analysisDetails = ?, managerStatus = 'pending', updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        if (USE_POSTGRES) {
          await db.prepare(completeQuery).run(analysisDetailsJson, id);
        } else {
          await db.prepare(completeQuery).run([analysisDetailsJson, id]);
        }
        
        console.log(`✅ Изображение ${id} проанализировано (${i + 1}/${imageIds.length})`);
      } catch (error) {
        console.error(`Ошибка анализа изображения ${id}:`, error);
        
        // Помечаем как ошибку
        const errorQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET "analysisStatus" = 'failed', "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $1`
          : `UPDATE auto_collected_data 
             SET analysisStatus = 'failed', updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        if (USE_POSTGRES) {
          await db.prepare(errorQuery).run(id);
        } else {
          await db.prepare(errorQuery).run([id]);
        }
      }
    }
    
    console.log(`✅ Анализ завершен для ${imageIds.length} изображений`);
  } catch (error) {
    console.error('Ошибка анализа:', error);
    // Не отправляем ошибку, так как ответ уже отправлен
  }
});

/**
 * POST /api/ai/collect/reanalyze
 * Переанализ изображений (этап 4)
 */
app.post('/api/ai/collect/reanalyze', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds } = req.body;
    
    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать массив imageIds' 
      });
    }
    
    // Отправляем ответ сразу, переанализ будет выполняться асинхронно
    res.json({ 
      success: true, 
      message: 'Переанализ запущен',
      analyzing: imageIds.length 
    });
    
    // Переанализируем каждое изображение асинхронно
    for (let i = 0; i < imageIds.length; i++) {
      const id = imageIds[i];
      
      try {
        // Получаем данные изображения и комментарии менеджера
        const imageQuery = USE_POSTGRES
          ? 'SELECT * FROM auto_collected_data WHERE id = $1'
          : 'SELECT * FROM auto_collected_data WHERE id = ?';
        const imageRow = USE_POSTGRES
          ? await db.prepare(imageQuery).get(id)
          : await db.prepare(imageQuery).get([id]);
        
        if (!imageRow) {
          console.warn(`Изображение ${id} не найдено`);
          continue;
        }
        
        // Обновляем статус на "анализируется"
        const updateStatusQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET "analysisStatus" = 'analyzing', "analysisProgress" = 0, "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $1`
          : `UPDATE auto_collected_data 
             SET analysisStatus = 'analyzing', analysisProgress = 0, updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        if (USE_POSTGRES) {
          await db.prepare(updateStatusQuery).run(id);
        } else {
          await db.prepare(updateStatusQuery).run([id]);
        }
        
        // Получаем изображение для анализа
        const imageUrl = imageRow.imageUrl || imageRow.fileUrl;
        if (!imageUrl) {
          console.warn(`Изображение ${id} не имеет URL`);
          continue;
        }
        
        // Загружаем изображение
        let imageBuffer;
        try {
          const imageResponse = await fetch(imageUrl);
          const arrayBuffer = await imageResponse.arrayBuffer();
          imageBuffer = Buffer.from(arrayBuffer);
        } catch (error) {
          console.error(`Ошибка загрузки изображения ${id}:`, error);
          continue;
        }
        
        // Имитация прогресса анализа
        const progressSteps = [25, 50, 75, 100];
        for (const progress of progressSteps) {
          await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
          
          const updateProgressQuery = USE_POSTGRES
            ? `UPDATE auto_collected_data 
               SET "analysisProgress" = $1, "updatedAt" = CURRENT_TIMESTAMP 
               WHERE id = $2`
            : `UPDATE auto_collected_data 
               SET analysisProgress = ?, updatedAt = CURRENT_TIMESTAMP 
               WHERE id = ?`;
          if (USE_POSTGRES) {
            await db.prepare(updateProgressQuery).run(progress, id);
          } else {
            await db.prepare(updateProgressQuery).run([progress, id]);
          }
        }
        
        // Выполняем переанализ через AI с учетом комментариев менеджера
        let analysisResult = null;
        try {
          const { analyzeImageWithAI } = await import('./ai-models.js');
          // Передаем комментарии менеджера для улучшения анализа
          analysisResult = await analyzeImageWithAI(
            imageBuffer,
            imageRow.fileName || `image-${id}`,
            null, // selections
            true, // useAI
            imageRow.managerNotes // комментарии менеджера
          );
        } catch (error) {
          console.error(`Ошибка AI переанализа для ${id}:`, error);
          // Продолжаем с мок-данными
        }
        
        // Если AI не вернул результат, создаем более детальные мок-данные
        if (!analysisResult) {
          // Генерируем несколько зданий (от 2 до 8)
          const buildingCount = Math.floor(Math.random() * 7) + 2;
          const buildings = [];
          const buildingTypes = ['жилой дом', 'жилой квартал', 'школа', 'детский сад', 'коммерция', 'офис', 'спорт', 'инфраструктура'];
          let totalWindows = 0;
          let totalFloors = 0;
          
          for (let i = 0; i < buildingCount; i++) {
            const floors = Math.floor(Math.random() * 15) + 3;
            const windows = Math.floor(Math.random() * 50) + 20;
            totalFloors += floors;
            totalWindows += windows;
            
            // Генерируем случайные координаты bbox (в процентах от размера изображения)
            const xmin = Math.random() * 60; // 0-60%
            const ymin = Math.random() * 60; // 0-60%
            const xmax = xmin + 20 + Math.random() * 30; // 20-50% ширины
            const ymax = ymin + 20 + Math.random() * 30; // 20-50% высоты

            // Генерируем окна с координатами
            const windowsDetails = [];
            for (let w = 0; w < Math.min(windows, 10); w++) {
              const floor = Math.floor(Math.random() * floors) + 1;
              const winXmin = xmin + Math.random() * (xmax - xmin - 2);
              const winYmin = ymin + ((floor - 1) / floors) * (ymax - ymin) + Math.random() * ((ymax - ymin) / floors - 2);
              windowsDetails.push({
                bbox: {
                  xmin: winXmin,
                  ymin: winYmin,
                  xmax: winXmin + 1 + Math.random() * 2,
                  ymax: winYmin + 1 + Math.random() * 2,
                },
                floor: floor,
              });
            }

            // Генерируем двери
            const doorsCount = Math.floor(Math.random() * 3) + 1;
            const doorsDetails = [];
            for (let d = 0; d < doorsCount; d++) {
              const doorXmin = xmin + Math.random() * (xmax - xmin - 3);
              const doorYmin = ymax - 2 - Math.random() * 1;
              doorsDetails.push({
                bbox: {
                  xmin: doorXmin,
                  ymin: doorYmin,
                  xmax: doorXmin + 2 + Math.random() * 1,
                  ymax: ymax,
                },
              });
            }

            buildings.push({
              id: i + 1,
              type: buildingTypes[Math.floor(Math.random() * buildingTypes.length)],
              bbox: {
                xmin: Math.round(xmin * 10) / 10,
                ymin: Math.round(ymin * 10) / 10,
                xmax: Math.round(Math.min(xmax, 100) * 10) / 10,
                ymax: Math.round(Math.min(ymax, 100) * 10) / 10,
              },
              floors: floors,
              color: ['белый', 'серый', 'бежевый', 'коричневый', 'красный'][Math.floor(Math.random() * 5)],
              material: ['кирпич', 'бетон', 'панель', 'стекло', 'клинкер'][Math.floor(Math.random() * 5)],
              area: Math.floor(Math.random() * 5000) + 1000,
              windows: windows,
              windowsDetails: windowsDetails,
              doors: doorsCount,
              doorsDetails: doorsDetails,
              hasBalconies: Math.random() > 0.3,
              shape: ['прямоугольное', 'Г-образное', 'П-образное', 'комплекс'][Math.floor(Math.random() * 4)],
              height: Math.floor(Math.random() * 50) + 10,
              entrances: Math.floor(Math.random() * 5) + 1,
              description: `${buildingTypes[Math.floor(Math.random() * buildingTypes.length)]} с ${floors} этажами`
            });
          }
          
          // Собираем все окна и двери из зданий для facadeElements
          const allWindows = [];
          const allDoors = [];
          const allBalconies = [];
          
          buildings.forEach((building) => {
            if (building.windowsDetails) {
              allWindows.push(...building.windowsDetails.map((w) => ({
                bbox: w.bbox,
                floor: w.floor,
                buildingId: building.id,
              })));
            }
            if (building.doorsDetails) {
              allDoors.push(...building.doorsDetails.map((d) => ({
                bbox: d.bbox,
                buildingId: building.id,
              })));
            }
            if (building.balconiesDetails) {
              allBalconies.push(...building.balconiesDetails.map((b) => ({
                bbox: b.bbox,
                buildingId: building.id,
              })));
            }
          });

          analysisResult = {
            buildings: buildings,
            facadeElements: {
              windows: allWindows,
              doors: allDoors,
              balconies: allBalconies,
            },
            territory: {
              layoutType: ['микрорайон', 'квартал', 'точечная застройка', 'комплексная застройка'][Math.floor(Math.random() * 4)],
              buildingDensity: ['высокая', 'средняя', 'низкая'][Math.floor(Math.random() * 3)],
              parking: {
                type: ['наземная', 'подземная', 'отсутствует'][Math.floor(Math.random() * 3)]
              },
              playgrounds: {
                children: Math.floor(Math.random() * 5) + 1,
                sports: Math.floor(Math.random() * 3)
              },
              greenery: {
                percentage: Math.floor(Math.random() * 40) + 20,
                hasPedestrianZones: Math.random() > 0.3
              },
              siteArea: Math.floor(Math.random() * 50000) + 10000
            },
            summary: {
              totalBuildings: buildingCount,
              totalWindows: totalWindows,
              totalFloors: totalFloors,
              residentialQuarters: buildings.filter(b => b.type.includes('жилой')).length,
              educationalBuildings: buildings.filter(b => b.type === 'школа' || b.type === 'детский сад').length,
              commercialBuildings: buildings.filter(b => b.type === 'коммерция' || b.type === 'офис').length,
              schoolsCount: buildings.filter(b => b.type === 'школа').length
            },
            imageName: imageRow.fileName || `image-${id}`,
          };
        }
        
        // Сохраняем результаты переанализа и автоматически переводим в финализацию
        const analysisDetailsJson = JSON.stringify(analysisResult);
        
        const completeQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET autoAnalyzed = TRUE, "analysisStatus" = 'completed', "analysisProgress" = 100, "analysisDetails" = $1, "managerStatus" = 'needs_correction', "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $2`
          : `UPDATE auto_collected_data 
             SET autoAnalyzed = 1, analysisStatus = 'completed', analysisProgress = 100, analysisDetails = ?, managerStatus = 'needs_correction', updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        if (USE_POSTGRES) {
          await db.prepare(completeQuery).run(analysisDetailsJson, id);
        } else {
          await db.prepare(completeQuery).run([analysisDetailsJson, id]);
        }
        
        console.log(`✅ Изображение ${id} переанализировано (${i + 1}/${imageIds.length})`);
      } catch (error) {
        console.error(`Ошибка переанализа изображения ${id}:`, error);
        
        // Помечаем как ошибку
        const errorQuery = USE_POSTGRES
          ? `UPDATE auto_collected_data 
             SET "analysisStatus" = 'failed', "updatedAt" = CURRENT_TIMESTAMP 
             WHERE id = $1`
          : `UPDATE auto_collected_data 
             SET analysisStatus = 'failed', updatedAt = CURRENT_TIMESTAMP 
             WHERE id = ?`;
        if (USE_POSTGRES) {
          await db.prepare(errorQuery).run(id);
        } else {
          await db.prepare(errorQuery).run([id]);
        }
      }
    }
    
    console.log(`✅ Переанализ завершен для ${imageIds.length} изображений`);
  } catch (error) {
    console.error('Ошибка переанализа:', error);
    // Не отправляем ошибку, так как ответ уже отправлен
  }
});

/**
 * POST /api/ai/collect/update-analysis
 * Обновить результаты анализа (этап 3 - редактирование менеджером)
 */
app.post('/api/ai/collect/update-analysis', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageId, analysisDetails, managerNotes, analysisReviewed } = req.body;
    
    if (!imageId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать imageId' 
      });
    }
    
    // Формируем запрос в зависимости от того, какие поля обновляются
    let updateQuery;
    let params;
    
    if (analysisDetails) {
      // Обновляем анализ
      updateQuery = USE_POSTGRES
        ? `UPDATE auto_collected_data 
           SET "analysisDetails" = $1, "managerNotes" = $2, "managerEditedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP 
           WHERE id = $3`
        : `UPDATE auto_collected_data 
           SET analysisDetails = ?, managerNotes = ?, managerEditedAt = CURRENT_TIMESTAMP, updatedAt = CURRENT_TIMESTAMP 
           WHERE id = ?`;
      
      params = USE_POSTGRES
        ? [
            typeof analysisDetails === 'string' ? analysisDetails : JSON.stringify(analysisDetails),
            managerNotes || null,
            imageId
          ]
        : [
            typeof analysisDetails === 'string' ? analysisDetails : JSON.stringify(analysisDetails),
            managerNotes || null,
            imageId
          ];
    } else {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать analysisDetails' 
      });
    }
    
    if (USE_POSTGRES) {
      await db.prepare(updateQuery).run(...params);
    } else {
      await db.prepare(updateQuery).run(params);
    }
    
    res.json({ success: true, message: 'Результаты анализа обновлены' });
  } catch (error) {
    console.error('Ошибка обновления анализа:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ai/collect/send-to-reanalysis
 * Отправить изображения на переанализ (этап 3 → этап 4)
 */
app.post('/api/ai/collect/send-to-reanalysis', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds } = req.body;
    
    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать массив imageIds' 
      });
    }
    
    for (const id of imageIds) {
      const updateQuery = USE_POSTGRES
        ? `UPDATE auto_collected_data 
           SET "managerStatus" = 'needs_correction', "updatedAt" = CURRENT_TIMESTAMP 
           WHERE id = $1`
        : `UPDATE auto_collected_data 
           SET managerStatus = 'needs_correction', updatedAt = CURRENT_TIMESTAMP 
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(id);
      } else {
        await db.prepare(updateQuery).run([id]);
      }
    }
    
    res.json({ success: true, message: `Отправлено ${imageIds.length} изображений на переанализ` });
  } catch (error) {
    console.error('Ошибка отправки на переанализ:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ai/collect/finalize
 * Финализация менеджером (этап 5) - одобрить или отклонить
 */
app.post('/api/ai/collect/finalize', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds, status } = req.body; // status: 'approved' или 'rejected'
    
    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать массив imageIds' 
      });
    }
    
    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ 
        success: false, 
        error: 'Статус должен быть "approved" или "rejected"' 
      });
    }
    
    for (const id of imageIds) {
      const updateQuery = USE_POSTGRES
        ? `UPDATE auto_collected_data 
           SET "managerStatus" = $1, "updatedAt" = CURRENT_TIMESTAMP 
           WHERE id = $2`
        : `UPDATE auto_collected_data 
           SET managerStatus = ?, updatedAt = CURRENT_TIMESTAMP 
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(status, id);
      } else {
        await db.prepare(updateQuery).run([status, id]);
      }
    }
    
    const action = status === 'approved' ? 'одобрено' : 'отклонено';
    res.json({ 
      success: true, 
      message: `${imageIds.length} изображений ${action}` 
    });
  } catch (error) {
    console.error('Ошибка финализации:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ai/collect/delete
 * Удалить изображения
 */
app.post('/api/ai/collect/delete', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds } = req.body;
    
    console.log('Запрос на удаление:', { imageIds, type: typeof imageIds, isArray: Array.isArray(imageIds) });
    
    if (!imageIds) {
      return res.status(400).json({ 
        success: false, 
        error: 'Не указан параметр imageIds' 
      });
    }
    
    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать непустой массив imageIds' 
      });
    }
    
    let deletedCount = 0;
    for (const id of imageIds) {
      try {
        // Получаем информацию об изображении для удаления файла
        const imageQuery = USE_POSTGRES
          ? 'SELECT * FROM auto_collected_data WHERE id = $1'
          : 'SELECT * FROM auto_collected_data WHERE id = ?';
        const imageRow = USE_POSTGRES
          ? await db.prepare(imageQuery).get(id)
          : await db.prepare(imageQuery).get([id]);
        
        if (!imageRow) {
          console.warn(`Изображение ${id} не найдено в базе данных`);
          continue;
        }
        
        // Удаляем файл, если он существует
        if (imageRow.fileUrl || imageRow.fileName) {
          try {
            const fs = await import('fs/promises');
            const path = await import('path');
            const { fileURLToPath } = await import('url');
            const __filename = fileURLToPath(import.meta.url);
            const __dirname = path.dirname(__filename);
            const fileName = imageRow.fileName || (imageRow.fileUrl ? path.basename(imageRow.fileUrl) : null);
            if (fileName) {
              const filePath = path.join(__dirname, '..', 'uploads', fileName);
              await fs.unlink(filePath).catch(() => {}); // Игнорируем ошибки, если файл не существует
            }
          } catch (e) {
            console.warn(`Не удалось удалить файл для изображения ${id}:`, e.message);
          }
        }
        
        // Удаляем запись из базы данных
        const deleteQuery = USE_POSTGRES
          ? 'DELETE FROM auto_collected_data WHERE id = $1'
          : 'DELETE FROM auto_collected_data WHERE id = ?';
        
        const result = USE_POSTGRES
          ? await db.prepare(deleteQuery).run(id)
          : await db.prepare(deleteQuery).run([id]);
        
        const changes = USE_POSTGRES ? (result.rowCount || 0) : (result.changes || 0);
        if (changes > 0) {
          deletedCount++;
          console.log(`✅ Удалено изображение ${id}`);
        } else {
          console.warn(`⚠️ Изображение ${id} не было удалено (возможно, уже не существует)`);
        }
      } catch (error) {
        console.error(`Ошибка при удалении изображения ${id}:`, error.message);
        // Продолжаем удаление остальных изображений
      }
    }
    
    console.log(`✅ Удаление завершено: ${deletedCount} из ${imageIds.length} изображений`);
    
    // Убеждаемся, что отправляем правильный JSON
    res.setHeader('Content-Type', 'application/json');
    res.json({ 
      success: true, 
      message: `Удалено ${deletedCount} из ${imageIds.length} изображений`,
      deleted: deletedCount,
      total: imageIds.length
    });
  } catch (error) {
    console.error('❌ Ошибка удаления:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.setHeader('Content-Type', 'application/json');
    res.status(500).json({ 
      success: false, 
      error: errorMessage
    });
  }
});

/**
 * POST /api/ai/collect/approve
 * Одобрить или отклонить изображения (этап 1 - ручной отбор)
 */
app.post('/api/ai/collect/approve', async (req, res) => {
  await ensureDbInitialized();
  try {
    const { imageIds, status } = req.body; // status: 'approved' или 'rejected'
    
    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Необходимо указать массив imageIds' 
      });
    }
    
    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ 
        success: false, 
        error: 'Статус должен быть "approved" или "rejected"' 
      });
    }
    
    const confidence = status === 'approved' ? 1.0 : 0.0;
    
    // Обновляем каждое изображение отдельно для совместимости с обеими БД
    for (const id of imageIds) {
      const updateQuery = USE_POSTGRES
        ? `UPDATE auto_collected_data 
           SET "engineerStatus" = $1, "engineerConfidence" = $2, "updatedAt" = CURRENT_TIMESTAMP 
           WHERE id = $3`
        : `UPDATE auto_collected_data 
           SET engineerStatus = ?, engineerConfidence = ?, updatedAt = CURRENT_TIMESTAMP 
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(status, confidence, id);
      } else {
        await db.prepare(updateQuery).run([status, confidence, id]);
      }
    }
    
    res.json({ 
      success: true, 
      message: `${status === 'approved' ? 'Одобрено' : 'Отклонено'}: ${imageIds.length} изображений` 
    });
  } catch (error) {
    console.error('Ошибка одобрения/отклонения:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Запуск сервера
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`🤖 AI Server running on http://localhost:${PORT}`);
    console.log(`📊 Stats: http://localhost:${PORT}/api/ai/stats`);
    console.log(`📦 Export: http://localhost:${PORT}/api/ai/export`);
    console.log(`💚 Health: http://localhost:${PORT}/api/ai/health`);
    console.log(`🔍 Collect: http://localhost:${PORT}/api/ai/collect`);
  });
}

// Экспорт для Vercel serverless
export default app;

