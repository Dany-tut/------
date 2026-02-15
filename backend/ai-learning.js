// Модуль для онлайн-обучения AI на основе накопленных данных
import { getDb } from './db.js';
import { ensureDbInitialized } from './db.js';

const USE_POSTGRES = !!process.env.DATABASE_URL || !!process.env.POSTGRES_URL || !!process.env.POSTGRES_PRISMA_URL;

/**
 * Находит похожие случаи в базе данных на основе характеристик
 */
async function findSimilarCases(characteristics, limit = 5) {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Ищем в training_data случаи с похожими характеристиками
    const query = USE_POSTGRES
      ? `SELECT * FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         ORDER BY "createdAt" DESC
         LIMIT $1`
      : `SELECT * FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         ORDER BY createdAt DESC
         LIMIT ?`;
    
    const results = USE_POSTGRES
      ? await db.prepare(query).all(limit)
      : await db.prepare(query).all([limit]);
    
    // Фильтруем по похожести (упрощенная логика)
    const similarCases = results
      .map(row => {
        try {
          const annotation = typeof row.annotation === 'string' 
            ? JSON.parse(row.annotation) 
            : row.annotation;
          
          if (!annotation || !annotation.buildings) return null;
          
          // Простая метрика похожести: количество зданий и категории
          const buildingCount = annotation.buildings.length;
          const categories = annotation.buildings.map(b => b.category || b.selection?.category);
          const targetCategories = characteristics.buildings?.map(b => b.category) || [];
          
          // Считаем совпадения категорий
          const categoryMatches = categories.filter(cat => 
            targetCategories.includes(cat)
          ).length;
          
          const similarity = categoryMatches / Math.max(categories.length, targetCategories.length, 1);
          
          return {
            ...row,
            annotation,
            similarity,
            buildingCount,
          };
        } catch (e) {
          return null;
        }
      })
      .filter(c => c !== null)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
    
    return similarCases;
  } catch (error) {
    console.error('Ошибка поиска похожих случаев:', error);
    return [];
  }
}

/**
 * Улучшает анализ на основе похожих случаев из базы данных
 */
export async function improveAnalysisWithLearning(analysis, characteristics, selections) {
  try {
    // Ищем похожие случаи
    const similarCases = await findSimilarCases(characteristics, 5);
    
    if (similarCases.length === 0) {
      return {
        ...analysis,
        learningApplied: false,
        learningSource: 'none',
      };
    }
    
    // Улучшаем анализ на основе похожих случаев
    const improvedBuildings = analysis.buildings.map((building, idx) => {
      // Ищем похожие здания в похожих случаях
      const similarBuildings = similarCases
        .flatMap(case_ => {
          try {
            const annotation = case_.annotation;
            return annotation.buildings || [];
          } catch (e) {
            return [];
          }
        })
        .filter(b => {
          // Фильтруем по категории
          const bCategory = b.category || b.selection?.category;
          return bCategory === building.category;
        });
      
      if (similarBuildings.length === 0) {
        return building;
      }
      
      // Берем средние значения из похожих зданий
      const avgFloors = similarBuildings
        .map(b => b.height?.floors || b.analysis?.height?.floors)
        .filter(f => f !== undefined && f !== null)
        .reduce((sum, f, _, arr) => sum + f / arr.length, 0);
      
      const commonMaterials = similarBuildings
        .flatMap(b => b.materials || b.analysis?.materials || [])
        .reduce((acc, m) => {
          const name = m.name || m.type || '';
          acc[name] = (acc[name] || 0) + 1;
          return acc;
        }, {});
      
      const topMaterials = Object.entries(commonMaterials)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => ({
          name,
          type: 'facade',
          description: name,
          confidence: 0.8,
        }));
      
      // Улучшаем здание на основе похожих
      return {
        ...building,
        height: building.height ? {
          ...building.height,
          floors: avgFloors > 0 ? Math.round(avgFloors) : building.height.floors,
        } : building.height,
        materials: topMaterials.length > 0 ? topMaterials : building.materials,
      };
    });
    
    return {
      ...analysis,
      buildings: improvedBuildings,
      learningApplied: true,
      learningSource: 'similar-cases',
      similarCasesCount: similarCases.length,
    };
  } catch (error) {
    console.error('Ошибка улучшения анализа:', error);
    return {
      ...analysis,
      learningApplied: false,
      learningSource: 'error',
      error: error.message,
    };
  }
}

/**
 * Сохраняет случай для будущего обучения
 */
export async function saveCaseForLearning(imageId, analysis, selections) {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Сохраняем в training_data, если еще не сохранено
    const checkQuery = USE_POSTGRES
      ? 'SELECT id FROM training_data WHERE id = $1'
      : 'SELECT id FROM training_data WHERE id = ?';
    
    const existing = USE_POSTGRES
      ? await db.prepare(checkQuery).get(imageId)
      : await db.prepare(checkQuery).get([imageId]);
    
    if (existing) {
      // Обновляем существующую запись
      const annotation = {
        buildings: analysis.buildings || [],
        environment: analysis.environment || {},
      };
      
      const updateQuery = USE_POSTGRES
        ? `UPDATE training_data 
           SET annotation = $1, "updatedAt" = CURRENT_TIMESTAMP
           WHERE id = $2`
        : `UPDATE training_data 
           SET annotation = ?, updatedAt = CURRENT_TIMESTAMP
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(JSON.stringify(annotation), imageId);
      } else {
        await db.prepare(updateQuery).run([JSON.stringify(annotation), imageId]);
      }
    } else {
      // Создаем новую запись (если есть данные о файле)
      // Это будет вызвано только если файл уже загружен в training_data
      console.log('Случай для обучения не найден в training_data:', imageId);
    }
  } catch (error) {
    console.error('Ошибка сохранения случая для обучения:', error);
    // Не прерываем выполнение, если не удалось сохранить
  }
}

/**
 * Обновляет правила AI на основе накопленной статистики
 */
export async function updateAIRules() {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Собираем статистику из training_data и analysis_feedback
    const trainingQuery = USE_POSTGRES
      ? `SELECT annotation FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         AND reviewStatus = 'approved'`
      : `SELECT annotation FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         AND reviewStatus = 'approved'`;
    
    const trainingResults = USE_POSTGRES
      ? await db.prepare(trainingQuery).all()
      : await db.prepare(trainingQuery).all();
    
    // Собираем статистику из обратной связи
    const feedbackQuery = USE_POSTGRES
      ? `SELECT corrections FROM analysis_feedback 
         WHERE corrections IS NOT NULL 
         AND corrections != 'null'
         AND status = 'approved'`
      : `SELECT corrections FROM analysis_feedback 
         WHERE corrections IS NOT NULL 
         AND corrections != 'null'
         AND status = 'approved'`;
    
    const feedbackResults = USE_POSTGRES
      ? await db.prepare(feedbackQuery).all()
      : await db.prepare(feedbackQuery).all();
    
    // Анализируем статистику и обновляем правила
    const rules = {
      colors: { defaultColors: [], keywords: {} },
      materials: { defaultMaterials: [], keywords: {} },
      floors: { defaultRange: { min: 1, max: 25 } },
      area: { defaultRange: { min: 1000, max: 6000 }, patterns: ['(\\d+)\\s*м²', '(\\d+)\\s*кв\\.?м', '(\\d+)\\s*м2'] },
      detailLevels: {
        facade: {
          commercial: { threshold: 5, above: 'high', below: 'medium' },
          skyscraper: 'very_high',
          high: 'high',
          medium: { threshold: 10, above: 'high', below: 'medium' },
          low: { threshold: 5, above: 'medium', below: 'low' },
        },
      },
      environment: {
        minElements: 2,
        maxElements: 5,
        elements: ['Деревья', 'Кустарники', 'Газон', 'Дорожки', 'Парковка'],
      },
      confidence: {
        newMaterial: 0.7,
      },
      calculations: {
        detailLevelWeights: {
          low: 1,
          medium: 2,
          high: 3,
          very_high: 4,
        },
      },
    };
    
    // Анализируем цвета
    const colorStats = new Map();
    const materialStats = new Map();
    const floorStats = [];
    const areaStats = [];
    
    // Обрабатываем training_data
    for (const row of trainingResults) {
      try {
        const annotation = typeof row.annotation === 'string' 
          ? JSON.parse(row.annotation) 
          : row.annotation;
        
        if (annotation?.buildings) {
          for (const building of annotation.buildings) {
            // Цвета
            const color = building.color?.primary || building.analysis?.color?.primary;
            if (color) {
              colorStats.set(color, (colorStats.get(color) || 0) + 1);
            }
            
            // Материалы
            const materials = building.materials || building.analysis?.materials || [];
            for (const mat of materials) {
              const name = mat.name || mat.type || '';
              if (name) {
                materialStats.set(name, (materialStats.get(name) || 0) + 1);
              }
            }
            
            // Этажи
            const floors = building.height?.floors || building.analysis?.height?.floors;
            if (floors && floors > 0) {
              floorStats.push(floors);
            }
            
            // Площадь
            const area = building.area || building.analysis?.area;
            if (area && area > 0) {
              areaStats.push(area);
            }
          }
        }
      } catch (e) {
        // Пропускаем некорректные данные
      }
    }
    
    // Обрабатываем обратную связь
    for (const row of feedbackResults) {
      try {
        const corrections = typeof row.corrections === 'string' 
          ? JSON.parse(row.corrections) 
          : row.corrections;
        
        if (corrections?.buildings) {
          for (const building of corrections.buildings) {
            if (building.corrections) {
              // Цвета из исправлений
              const color = building.corrections.color?.primary;
              if (color) {
                colorStats.set(color, (colorStats.get(color) || 0) + 2); // Исправления весят больше
              }
              
              // Материалы из исправлений
              const materials = building.corrections.materials || [];
              for (const mat of materials) {
                const name = mat.name || mat.type || '';
                if (name) {
                  materialStats.set(name, (materialStats.get(name) || 0) + 2);
                }
              }
              
              // Этажи из исправлений
              const floors = building.corrections.height?.floors;
              if (floors && floors > 0) {
                floorStats.push(floors);
              }
              
              // Площадь из исправлений
              const area = building.corrections.area;
              if (area && typeof area === 'number' && area > 0) {
                areaStats.push(area);
              } else if (area && typeof area === 'object' && area.min) {
                areaStats.push(area.min);
                if (area.max) areaStats.push(area.max);
              }
            }
          }
        }
      } catch (e) {
        // Пропускаем некорректные данные
      }
    }
    
    // Обновляем правила на основе статистики
    // Топ-5 цветов
    const topColors = Array.from(colorStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([color, count]) => ({
        primary: color,
        description: color,
        confidence: Math.min(0.9, 0.5 + (count / 100)),
      }));
    
    if (topColors.length > 0) {
      rules.colors.defaultColors = topColors;
    }
    
    // Топ-5 материалов
    const topMaterials = Array.from(materialStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        type: 'facade',
        description: name,
        confidence: Math.min(0.9, 0.5 + (count / 100)),
      }));
    
    if (topMaterials.length > 0) {
      rules.materials.defaultMaterials = topMaterials;
    }
    
    // Диапазон этажей
    if (floorStats.length > 0) {
      const sorted = floorStats.sort((a, b) => a - b);
      const min = Math.max(1, Math.floor(sorted[0]));
      const max = Math.min(100, Math.ceil(sorted[sorted.length - 1]));
      rules.floors.defaultRange = { min, max };
    }
    
    // Диапазон площади
    if (areaStats.length > 0) {
      const sorted = areaStats.sort((a, b) => a - b);
      const min = Math.max(100, Math.floor(sorted[0]));
      const max = Math.min(100000, Math.ceil(sorted[sorted.length - 1]));
      rules.area.defaultRange = { min, max };
    }
    
    // Сохраняем правила в базу данных
    const now = new Date().toISOString();
    const rulesJson = JSON.stringify(rules);
    
    const upsertQuery = USE_POSTGRES
      ? `INSERT INTO ai_rules (id, "ruleType", "ruleKey", "ruleValue", "confidence", "usageCount", "lastUpdated", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT ("ruleType", "ruleKey") 
         DO UPDATE SET "ruleValue" = $4, "lastUpdated" = $7, "usageCount" = ai_rules."usageCount" + 1`
      : `INSERT INTO ai_rules (id, ruleType, ruleKey, ruleValue, confidence, usageCount, lastUpdated, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (ruleType, ruleKey) 
         DO UPDATE SET ruleValue = ?, lastUpdated = ?, usageCount = usageCount + 1`;
    
    const ruleId = `rules-${Date.now()}`;
    const params = USE_POSTGRES
      ? [
          ruleId,
          'main',
          'all',
          rulesJson,
          0.8,
          trainingResults.length + feedbackResults.length,
          now,
          now,
        ]
      : [
          ruleId,
          'main',
          'all',
          rulesJson,
          0.8,
          trainingResults.length + feedbackResults.length,
          now,
          now,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(upsertQuery).run(...params);
    } else {
      // SQLite не поддерживает ON CONFLICT UPDATE напрямую, используем отдельные запросы
      const checkQuery = 'SELECT id FROM ai_rules WHERE ruleType = ? AND ruleKey = ?';
      const existing = await db.prepare(checkQuery).get(['main', 'all']);
      
      if (existing) {
        const updateQuery = `UPDATE ai_rules 
                             SET ruleValue = ?, lastUpdated = ?, usageCount = usageCount + 1
                             WHERE ruleType = ? AND ruleKey = ?`;
        await db.prepare(updateQuery).run([rulesJson, now, 'main', 'all']);
      } else {
        await db.prepare(`INSERT INTO ai_rules (id, ruleType, ruleKey, ruleValue, confidence, usageCount, lastUpdated, createdAt)
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(params);
      }
    }
    
    console.log(`✅ Правила AI обновлены на основе ${trainingResults.length} случаев обучения и ${feedbackResults.length} обратных связей`);
    
    return {
      success: true,
      casesAnalyzed: trainingResults.length + feedbackResults.length,
      rulesUpdated: {
        colors: topColors.length,
        materials: topMaterials.length,
        floors: floorStats.length > 0,
        area: areaStats.length > 0,
      },
      timestamp: now,
    };
  } catch (error) {
    console.error('Ошибка обновления правил AI:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Получает актуальные правила AI из базы данных
 */
export async function getAIRules() {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    const query = USE_POSTGRES
      ? `SELECT "ruleValue" FROM ai_rules 
         WHERE "ruleType" = 'main' AND "ruleKey" = 'all'
         ORDER BY "lastUpdated" DESC
         LIMIT 1`
      : `SELECT ruleValue FROM ai_rules 
         WHERE ruleType = 'main' AND ruleKey = 'all'
         ORDER BY lastUpdated DESC
         LIMIT 1`;
    
    const result = USE_POSTGRES
      ? await db.prepare(query).get()
      : await db.prepare(query).get();
    
    if (result && result.ruleValue) {
      return JSON.parse(result.ruleValue);
    }
    
    // Возвращаем правила по умолчанию, если в базе нет
    return null;
  } catch (error) {
    console.error('Ошибка получения правил AI:', error);
    return null;
  }
}

import { ensureDbInitialized } from './db.js';

const USE_POSTGRES = !!process.env.DATABASE_URL || !!process.env.POSTGRES_URL || !!process.env.POSTGRES_PRISMA_URL;

/**
 * Находит похожие случаи в базе данных на основе характеристик
 */
async function findSimilarCases(characteristics, limit = 5) {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Ищем в training_data случаи с похожими характеристиками
    const query = USE_POSTGRES
      ? `SELECT * FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         ORDER BY "createdAt" DESC
         LIMIT $1`
      : `SELECT * FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         ORDER BY createdAt DESC
         LIMIT ?`;
    
    const results = USE_POSTGRES
      ? await db.prepare(query).all(limit)
      : await db.prepare(query).all([limit]);
    
    // Фильтруем по похожести (упрощенная логика)
    const similarCases = results
      .map(row => {
        try {
          const annotation = typeof row.annotation === 'string' 
            ? JSON.parse(row.annotation) 
            : row.annotation;
          
          if (!annotation || !annotation.buildings) return null;
          
          // Простая метрика похожести: количество зданий и категории
          const buildingCount = annotation.buildings.length;
          const categories = annotation.buildings.map(b => b.category || b.selection?.category);
          const targetCategories = characteristics.buildings?.map(b => b.category) || [];
          
          // Считаем совпадения категорий
          const categoryMatches = categories.filter(cat => 
            targetCategories.includes(cat)
          ).length;
          
          const similarity = categoryMatches / Math.max(categories.length, targetCategories.length, 1);
          
          return {
            ...row,
            annotation,
            similarity,
            buildingCount,
          };
        } catch (e) {
          return null;
        }
      })
      .filter(c => c !== null)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
    
    return similarCases;
  } catch (error) {
    console.error('Ошибка поиска похожих случаев:', error);
    return [];
  }
}

/**
 * Улучшает анализ на основе похожих случаев из базы данных
 */
export async function improveAnalysisWithLearning(analysis, characteristics, selections) {
  try {
    // Ищем похожие случаи
    const similarCases = await findSimilarCases(characteristics, 5);
    
    if (similarCases.length === 0) {
      return {
        ...analysis,
        learningApplied: false,
        learningSource: 'none',
      };
    }
    
    // Улучшаем анализ на основе похожих случаев
    const improvedBuildings = analysis.buildings.map((building, idx) => {
      // Ищем похожие здания в похожих случаях
      const similarBuildings = similarCases
        .flatMap(case_ => {
          try {
            const annotation = case_.annotation;
            return annotation.buildings || [];
          } catch (e) {
            return [];
          }
        })
        .filter(b => {
          // Фильтруем по категории
          const bCategory = b.category || b.selection?.category;
          return bCategory === building.category;
        });
      
      if (similarBuildings.length === 0) {
        return building;
      }
      
      // Берем средние значения из похожих зданий
      const avgFloors = similarBuildings
        .map(b => b.height?.floors || b.analysis?.height?.floors)
        .filter(f => f !== undefined && f !== null)
        .reduce((sum, f, _, arr) => sum + f / arr.length, 0);
      
      const commonMaterials = similarBuildings
        .flatMap(b => b.materials || b.analysis?.materials || [])
        .reduce((acc, m) => {
          const name = m.name || m.type || '';
          acc[name] = (acc[name] || 0) + 1;
          return acc;
        }, {});
      
      const topMaterials = Object.entries(commonMaterials)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => ({
          name,
          type: 'facade',
          description: name,
          confidence: 0.8,
        }));
      
      // Улучшаем здание на основе похожих
      return {
        ...building,
        height: building.height ? {
          ...building.height,
          floors: avgFloors > 0 ? Math.round(avgFloors) : building.height.floors,
        } : building.height,
        materials: topMaterials.length > 0 ? topMaterials : building.materials,
      };
    });
    
    return {
      ...analysis,
      buildings: improvedBuildings,
      learningApplied: true,
      learningSource: 'similar-cases',
      similarCasesCount: similarCases.length,
    };
  } catch (error) {
    console.error('Ошибка улучшения анализа:', error);
    return {
      ...analysis,
      learningApplied: false,
      learningSource: 'error',
      error: error.message,
    };
  }
}

/**
 * Сохраняет случай для будущего обучения
 */
export async function saveCaseForLearning(imageId, analysis, selections) {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Сохраняем в training_data, если еще не сохранено
    const checkQuery = USE_POSTGRES
      ? 'SELECT id FROM training_data WHERE id = $1'
      : 'SELECT id FROM training_data WHERE id = ?';
    
    const existing = USE_POSTGRES
      ? await db.prepare(checkQuery).get(imageId)
      : await db.prepare(checkQuery).get([imageId]);
    
    if (existing) {
      // Обновляем существующую запись
      const annotation = {
        buildings: analysis.buildings || [],
        environment: analysis.environment || {},
      };
      
      const updateQuery = USE_POSTGRES
        ? `UPDATE training_data 
           SET annotation = $1, "updatedAt" = CURRENT_TIMESTAMP
           WHERE id = $2`
        : `UPDATE training_data 
           SET annotation = ?, updatedAt = CURRENT_TIMESTAMP
           WHERE id = ?`;
      
      if (USE_POSTGRES) {
        await db.prepare(updateQuery).run(JSON.stringify(annotation), imageId);
      } else {
        await db.prepare(updateQuery).run([JSON.stringify(annotation), imageId]);
      }
    } else {
      // Создаем новую запись (если есть данные о файле)
      // Это будет вызвано только если файл уже загружен в training_data
      console.log('Случай для обучения не найден в training_data:', imageId);
    }
  } catch (error) {
    console.error('Ошибка сохранения случая для обучения:', error);
    // Не прерываем выполнение, если не удалось сохранить
  }
}

/**
 * Обновляет правила AI на основе накопленной статистики
 */
export async function updateAIRules() {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    // Собираем статистику из training_data и analysis_feedback
    const trainingQuery = USE_POSTGRES
      ? `SELECT annotation FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         AND reviewStatus = 'approved'`
      : `SELECT annotation FROM training_data 
         WHERE annotation IS NOT NULL 
         AND annotation != 'null'
         AND isActive = 1
         AND reviewStatus = 'approved'`;
    
    const trainingResults = USE_POSTGRES
      ? await db.prepare(trainingQuery).all()
      : await db.prepare(trainingQuery).all();
    
    // Собираем статистику из обратной связи
    const feedbackQuery = USE_POSTGRES
      ? `SELECT corrections FROM analysis_feedback 
         WHERE corrections IS NOT NULL 
         AND corrections != 'null'
         AND status = 'approved'`
      : `SELECT corrections FROM analysis_feedback 
         WHERE corrections IS NOT NULL 
         AND corrections != 'null'
         AND status = 'approved'`;
    
    const feedbackResults = USE_POSTGRES
      ? await db.prepare(feedbackQuery).all()
      : await db.prepare(feedbackQuery).all();
    
    // Анализируем статистику и обновляем правила
    const rules = {
      colors: { defaultColors: [], keywords: {} },
      materials: { defaultMaterials: [], keywords: {} },
      floors: { defaultRange: { min: 1, max: 25 } },
      area: { defaultRange: { min: 1000, max: 6000 }, patterns: ['(\\d+)\\s*м²', '(\\d+)\\s*кв\\.?м', '(\\d+)\\s*м2'] },
      detailLevels: {
        facade: {
          commercial: { threshold: 5, above: 'high', below: 'medium' },
          skyscraper: 'very_high',
          high: 'high',
          medium: { threshold: 10, above: 'high', below: 'medium' },
          low: { threshold: 5, above: 'medium', below: 'low' },
        },
      },
      environment: {
        minElements: 2,
        maxElements: 5,
        elements: ['Деревья', 'Кустарники', 'Газон', 'Дорожки', 'Парковка'],
      },
      confidence: {
        newMaterial: 0.7,
      },
      calculations: {
        detailLevelWeights: {
          low: 1,
          medium: 2,
          high: 3,
          very_high: 4,
        },
      },
    };
    
    // Анализируем цвета
    const colorStats = new Map();
    const materialStats = new Map();
    const floorStats = [];
    const areaStats = [];
    
    // Обрабатываем training_data
    for (const row of trainingResults) {
      try {
        const annotation = typeof row.annotation === 'string' 
          ? JSON.parse(row.annotation) 
          : row.annotation;
        
        if (annotation?.buildings) {
          for (const building of annotation.buildings) {
            // Цвета
            const color = building.color?.primary || building.analysis?.color?.primary;
            if (color) {
              colorStats.set(color, (colorStats.get(color) || 0) + 1);
            }
            
            // Материалы
            const materials = building.materials || building.analysis?.materials || [];
            for (const mat of materials) {
              const name = mat.name || mat.type || '';
              if (name) {
                materialStats.set(name, (materialStats.get(name) || 0) + 1);
              }
            }
            
            // Этажи
            const floors = building.height?.floors || building.analysis?.height?.floors;
            if (floors && floors > 0) {
              floorStats.push(floors);
            }
            
            // Площадь
            const area = building.area || building.analysis?.area;
            if (area && area > 0) {
              areaStats.push(area);
            }
          }
        }
      } catch (e) {
        // Пропускаем некорректные данные
      }
    }
    
    // Обрабатываем обратную связь
    for (const row of feedbackResults) {
      try {
        const corrections = typeof row.corrections === 'string' 
          ? JSON.parse(row.corrections) 
          : row.corrections;
        
        if (corrections?.buildings) {
          for (const building of corrections.buildings) {
            if (building.corrections) {
              // Цвета из исправлений
              const color = building.corrections.color?.primary;
              if (color) {
                colorStats.set(color, (colorStats.get(color) || 0) + 2); // Исправления весят больше
              }
              
              // Материалы из исправлений
              const materials = building.corrections.materials || [];
              for (const mat of materials) {
                const name = mat.name || mat.type || '';
                if (name) {
                  materialStats.set(name, (materialStats.get(name) || 0) + 2);
                }
              }
              
              // Этажи из исправлений
              const floors = building.corrections.height?.floors;
              if (floors && floors > 0) {
                floorStats.push(floors);
              }
              
              // Площадь из исправлений
              const area = building.corrections.area;
              if (area && typeof area === 'number' && area > 0) {
                areaStats.push(area);
              } else if (area && typeof area === 'object' && area.min) {
                areaStats.push(area.min);
                if (area.max) areaStats.push(area.max);
              }
            }
          }
        }
      } catch (e) {
        // Пропускаем некорректные данные
      }
    }
    
    // Обновляем правила на основе статистики
    // Топ-5 цветов
    const topColors = Array.from(colorStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([color, count]) => ({
        primary: color,
        description: color,
        confidence: Math.min(0.9, 0.5 + (count / 100)),
      }));
    
    if (topColors.length > 0) {
      rules.colors.defaultColors = topColors;
    }
    
    // Топ-5 материалов
    const topMaterials = Array.from(materialStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        type: 'facade',
        description: name,
        confidence: Math.min(0.9, 0.5 + (count / 100)),
      }));
    
    if (topMaterials.length > 0) {
      rules.materials.defaultMaterials = topMaterials;
    }
    
    // Диапазон этажей
    if (floorStats.length > 0) {
      const sorted = floorStats.sort((a, b) => a - b);
      const min = Math.max(1, Math.floor(sorted[0]));
      const max = Math.min(100, Math.ceil(sorted[sorted.length - 1]));
      rules.floors.defaultRange = { min, max };
    }
    
    // Диапазон площади
    if (areaStats.length > 0) {
      const sorted = areaStats.sort((a, b) => a - b);
      const min = Math.max(100, Math.floor(sorted[0]));
      const max = Math.min(100000, Math.ceil(sorted[sorted.length - 1]));
      rules.area.defaultRange = { min, max };
    }
    
    // Сохраняем правила в базу данных
    const now = new Date().toISOString();
    const rulesJson = JSON.stringify(rules);
    
    const upsertQuery = USE_POSTGRES
      ? `INSERT INTO ai_rules (id, "ruleType", "ruleKey", "ruleValue", "confidence", "usageCount", "lastUpdated", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT ("ruleType", "ruleKey") 
         DO UPDATE SET "ruleValue" = $4, "lastUpdated" = $7, "usageCount" = ai_rules."usageCount" + 1`
      : `INSERT INTO ai_rules (id, ruleType, ruleKey, ruleValue, confidence, usageCount, lastUpdated, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (ruleType, ruleKey) 
         DO UPDATE SET ruleValue = ?, lastUpdated = ?, usageCount = usageCount + 1`;
    
    const ruleId = `rules-${Date.now()}`;
    const params = USE_POSTGRES
      ? [
          ruleId,
          'main',
          'all',
          rulesJson,
          0.8,
          trainingResults.length + feedbackResults.length,
          now,
          now,
        ]
      : [
          ruleId,
          'main',
          'all',
          rulesJson,
          0.8,
          trainingResults.length + feedbackResults.length,
          now,
          now,
        ];
    
    if (USE_POSTGRES) {
      await db.prepare(upsertQuery).run(...params);
    } else {
      // SQLite не поддерживает ON CONFLICT UPDATE напрямую, используем отдельные запросы
      const checkQuery = 'SELECT id FROM ai_rules WHERE ruleType = ? AND ruleKey = ?';
      const existing = await db.prepare(checkQuery).get(['main', 'all']);
      
      if (existing) {
        const updateQuery = `UPDATE ai_rules 
                             SET ruleValue = ?, lastUpdated = ?, usageCount = usageCount + 1
                             WHERE ruleType = ? AND ruleKey = ?`;
        await db.prepare(updateQuery).run([rulesJson, now, 'main', 'all']);
      } else {
        await db.prepare(`INSERT INTO ai_rules (id, ruleType, ruleKey, ruleValue, confidence, usageCount, lastUpdated, createdAt)
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(params);
      }
    }
    
    console.log(`✅ Правила AI обновлены на основе ${trainingResults.length} случаев обучения и ${feedbackResults.length} обратных связей`);
    
    return {
      success: true,
      casesAnalyzed: trainingResults.length + feedbackResults.length,
      rulesUpdated: {
        colors: topColors.length,
        materials: topMaterials.length,
        floors: floorStats.length > 0,
        area: areaStats.length > 0,
      },
      timestamp: now,
    };
  } catch (error) {
    console.error('Ошибка обновления правил AI:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Получает актуальные правила AI из базы данных
 */
export async function getAIRules() {
  await ensureDbInitialized();
  const db = getDb();
  
  try {
    const query = USE_POSTGRES
      ? `SELECT "ruleValue" FROM ai_rules 
         WHERE "ruleType" = 'main' AND "ruleKey" = 'all'
         ORDER BY "lastUpdated" DESC
         LIMIT 1`
      : `SELECT ruleValue FROM ai_rules 
         WHERE ruleType = 'main' AND ruleKey = 'all'
         ORDER BY lastUpdated DESC
         LIMIT 1`;
    
    const result = USE_POSTGRES
      ? await db.prepare(query).get()
      : await db.prepare(query).get();
    
    if (result && result.ruleValue) {
      return JSON.parse(result.ruleValue);
    }
    
    // Возвращаем правила по умолчанию, если в базе нет
    return null;
  } catch (error) {
    console.error('Ошибка получения правил AI:', error);
    return null;
  }
}
