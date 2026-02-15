// Движок расчетов на основе формул из Google Sheets

import type { CalculationMetrics } from '@/types/analysisFeedback';
import type { ImageAnalysisResult, AnalysisSummary } from '@/types/buildingAnalysis';

/**
 * Преобразует уровень проработки в сложность для расчетов
 */
function detailLevelToComplexity(level: 'low' | 'medium' | 'high' | 'very_high'): 'Просто' | 'Средне' | 'Сложно' {
  switch (level) {
    case 'low':
      return 'Просто';
    case 'medium':
      return 'Средне';
    case 'high':
    case 'very_high':
      return 'Сложно';
    default:
      return 'Средне';
  }
}

/**
 * Определяет категорию площади территории на основе количества зданий и площади
 */
function getTerritoryAreaCategory(
  buildingCount: number,
  totalArea?: number
): 'до 3 зданий' | '3- 5 зданий' | 'Большая больше 5 зданий' | 'Огромная от 10 Га' {
  if (buildingCount <= 3) {
    return 'до 3 зданий';
  } else if (buildingCount <= 5) {
    return '3- 5 зданий';
  } else if (buildingCount <= 10) {
    return 'Большая больше 5 зданий';
  } else {
    return 'Огромная от 10 Га';
  }
}

/**
 * Расчет фасадов на основе количества зданий и сложности
 */
function calculateFacades(
  buildingCount: number,
  facadeComplexity: 'Просто' | 'Средне' | 'Сложно'
): number {
  // Базовые значения из таблицы
  const baseValues: Record<string, Record<number, number>> = {
    'Просто': {
      3: 44,
      4: 47,
      5: 56,
      10: 109,
    },
    'Средне': {
      3: 98,
      4: 99,
      5: 92,
      10: 109,
    },
    'Сложно': {
      3: 98,
      4: 98,
      5: 98,
      10: 109,
    },
  };

  // Интерполяция между значениями
  const values = baseValues[facadeComplexity] || baseValues['Средне'];
  const keys = Object.keys(values).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) {
    return values[keys[0]];
  }
  if (buildingCount >= keys[keys.length - 1]) {
    return values[keys[keys.length - 1]];
  }
  
  // Линейная интерполяция
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(values[keys[i]] + (values[keys[i + 1]] - values[keys[i]]) * ratio);
    }
  }
  
  return values[keys[0]] || 50;
}

/**
 * Расчет переноса и подготовки зданий в UE
 */
function calculateBuildingTransferUE(
  buildingCount: number,
  facadeComplexity: 'Просто' | 'Средне' | 'Сложно'
): number {
  const baseValues: Record<string, Record<number, number>> = {
    'Просто': { 3: 4, 4: 7, 5: 8, 10: 17 },
    'Средне': { 3: 10, 4: 14, 5: 13, 10: 17 },
    'Сложно': { 3: 10, 4: 10, 5: 10, 10: 17 },
  };

  const values = baseValues[facadeComplexity] || baseValues['Средне'];
  const keys = Object.keys(values).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return values[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return values[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(values[keys[i]] + (values[keys[i + 1]] - values[keys[i]]) * ratio);
    }
  }
  
  return values[keys[0]] || 5;
}

/**
 * Расчет благоустройства
 */
function calculateLandscaping(
  buildingCount: number,
  courtyardComplexity: 'Просто' | 'Средне' | 'Сложно',
  territoryArea: string
): number {
  // Базовые значения из таблицы
  const baseValues: Record<number, number> = {
    3: 25,
    4: 17,
    5: 8,
    10: 31,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 20;
}

/**
 * Расчет переноса и настройки окружения в UE
 */
function calculateEnvironmentTransferUE(
  buildingCount: number,
  environmentComplexity: 'Просто' | 'Средне' | 'Сложно'
): number {
  const baseValues: Record<number, number> = {
    3: 7,
    4: 2,
    5: 1,
    10: 4,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 3;
}

/**
 * Расчет МАФ
 */
function calculateMAF(buildingCount: number, territoryArea: string): number {
  const baseValues: Record<number, number> = {
    3: 20,
    4: 11,
    5: 12,
    10: 6,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 15;
}

/**
 * Расчет расстановки МАФ
 */
function calculateMAFPlacement(buildingCount: number): number {
  const baseValues: Record<number, number> = {
    3: 4,
    4: 5,
    5: 5,
    10: 2,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 4;
}

/**
 * Расчет озеленения территории
 */
function calculateGreening(buildingCount: number, territoryArea: string): number {
  const baseValues: Record<number, number> = {
    3: 36,
    4: 25,
    5: 22,
    10: 12,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 30;
}

/**
 * Расчет окружения
 */
function calculateEnvironment(buildingCount: number, environmentComplexity: 'Просто' | 'Средне' | 'Сложно'): number {
  const baseValues: Record<number, number> = {
    3: 30,
    4: 28,
    5: 22,
    10: 22,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 25;
}

/**
 * Расчет благоустройства прилегающей территории
 */
function calculateAdjacentLandscaping(buildingCount: number): number {
  const baseValues: Record<number, number> = {
    3: 11,
    4: 25,
    5: 25,
    10: 20,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 20;
}

/**
 * Расчет интерьеров
 */
function calculateInteriors(buildingCount: number): number {
  const baseValues: Record<number, number> = {
    3: 3,
    4: 4,
    5: 8,
    10: 14,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 5;
}

/**
 * Расчет переноса интерьеров
 */
function calculateInteriorTransfer(buildingCount: number): number {
  const baseValues: Record<number, number> = {
    3: 2,
    4: 2,
    5: 4,
    10: 7,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 3;
}

/**
 * Расчет дизайна интерьеров
 */
function calculateInteriorDesign(buildingCount: number): number {
  // Базовое значение 45, увеличивается для больших проектов
  if (buildingCount >= 10) {
    return 57;
  }
  return 45;
}

/**
 * Расчет org
 */
function calculateOrg(buildingCount: number): number {
  const baseValues: Record<number, number> = {
    3: 1,
    4: 2,
    5: 3,
    10: 6,
  };

  const keys = Object.keys(baseValues).map(Number).sort((a, b) => a - b);
  
  if (buildingCount <= keys[0]) return baseValues[keys[0]];
  if (buildingCount >= keys[keys.length - 1]) return baseValues[keys[keys.length - 1]];
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (buildingCount >= keys[i] && buildingCount <= keys[i + 1]) {
      const ratio = (buildingCount - keys[i]) / (keys[i + 1] - keys[i]);
      return Math.round(baseValues[keys[i]] + (baseValues[keys[i + 1]] - baseValues[keys[i]]) * ratio);
    }
  }
  
  return baseValues[keys[0]] || 2;
}

/**
 * Расчет техподдержки (константа)
 */
function calculateSupport(): number {
  return 4;
}

/**
 * Основная функция расчета всех метрик на основе анализа
 */
export function calculateMetrics(
  summary: AnalysisSummary,
  results: ImageAnalysisResult[]
): CalculationMetrics {
  const buildingCount = summary.totalBuildings;
  const courtyardComplexity = detailLevelToComplexity(summary.courtyardDetailLevel);
  const environmentComplexity = detailLevelToComplexity(summary.environmentDetailLevel);
  const facadeComplexity = detailLevelToComplexity(summary.facadeDetailLevel);
  const territoryArea = getTerritoryAreaCategory(buildingCount, summary.totalArea);

  const facades = calculateFacades(buildingCount, facadeComplexity);
  const buildingTransferUE = calculateBuildingTransferUE(buildingCount, facadeComplexity);
  const landscaping = calculateLandscaping(buildingCount, courtyardComplexity, territoryArea);
  const environmentTransferUE = calculateEnvironmentTransferUE(buildingCount, environmentComplexity);
  const maf = calculateMAF(buildingCount, territoryArea);
  const mafPlacement = calculateMAFPlacement(buildingCount);
  const greening = calculateGreening(buildingCount, territoryArea);
  const environment = calculateEnvironment(buildingCount, environmentComplexity);
  const adjacentLandscaping = calculateAdjacentLandscaping(buildingCount);
  const interiors = calculateInteriors(buildingCount);
  const interiorTransfer = calculateInteriorTransfer(buildingCount);
  const interiorDesign = calculateInteriorDesign(buildingCount);
  const org = calculateOrg(buildingCount);
  const support = calculateSupport();

  // ИТОГО
  const total = facades +
    buildingTransferUE +
    landscaping +
    environmentTransferUE +
    maf +
    mafPlacement +
    greening +
    environment +
    adjacentLandscaping +
    interiors +
    interiorTransfer +
    interiorDesign +
    org +
    support;

  // Сотрудников (базовая формула: 3 для большинства проектов)
  const employees = buildingCount >= 10 ? 4 : 3;

  // Дней (примерно total / (employees * 8 часов в день))
  const days = Math.ceil(total / (employees * 8));

  return {
    buildingCount,
    courtyardComplexity,
    environmentComplexity,
    facadeComplexity,
    territoryArea,
    facades,
    buildingTransferUE,
    landscaping,
    environmentTransferUE,
    maf,
    mafPlacement,
    greening,
    environment,
    adjacentLandscaping,
    interiors,
    interiorTransfer,
    interiorDesign,
    org,
    support,
    total,
    employees,
    days,
  };
}
