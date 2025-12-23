// Калькулятор для КП на основе параметров проекта
// Основан на логике из Google Sheets: https://docs.google.com/spreadsheets/d/1TXGxebY1OLQ-g-7yCUY0mm9orCKyLOocXx5XyO66f9g/edit

export type ComplexityLevel = 'Просто' | 'Средне' | 'Сложно' | 'Очень сложно';

export interface QuoteCalculatorParams {
  // Количество зданий
  buildingCount: number; // 1-30
  // Внутренний двор
  courtyardComplexity: ComplexityLevel;
  // Окружение
  environmentComplexity: ComplexityLevel;
  // Фасады
  facadeComplexity: ComplexityLevel;
  // Площадь территории (в зданиях)
  territoryArea: { min: number; max: number }; // 1-30
  // Срок реализации проекта (дни)
  projectDuration: number; // 1-365
  // Базовая стоимость из выбранных функций
  baseCost: number;
}

export interface QuoteCalculationResult {
  // Себестоимость разработки (руб.)
  developmentCost: number;
  // Итоговая стоимость (руб.)
  finalCost: number;
  // Коэффициенты сложности
  complexityMultiplier: number;
  // Расчетные параметры
  calculatedParams: {
    buildingMultiplier: number;
    courtyardMultiplier: number;
    environmentMultiplier: number;
    facadeMultiplier: number;
    territoryMultiplier: number;
    durationMultiplier: number;
  };
}

// Коэффициенты сложности
const COMPLEXITY_MULTIPLIERS: Record<ComplexityLevel, number> = {
  'Просто': 1.0,
  'Средне': 1.3,
  'Сложно': 1.6,
  'Очень сложно': 2.0,
};

// Коэффициент для количества зданий
function getBuildingMultiplier(count: number): number {
  if (count === 1) return 1.0;
  if (count <= 3) return 1.2;
  if (count <= 5) return 1.4;
  if (count <= 10) return 1.6;
  if (count <= 20) return 1.8;
  return 2.0; // 21-30
}

// Коэффициент для площади территории
function getTerritoryMultiplier(area: { min: number; max: number }): number {
  const avg = (area.min + area.max) / 2;
  if (avg <= 1) return 1.0;
  if (avg <= 3) return 1.15;
  if (avg <= 5) return 1.3;
  if (avg <= 10) return 1.5;
  if (avg <= 20) return 1.7;
  return 2.0; // 21-30
}

// Коэффициент для срока реализации
function getDurationMultiplier(days: number): number {
  if (days <= 30) return 1.5; // Срочные проекты дороже
  if (days <= 60) return 1.3;
  if (days <= 90) return 1.2;
  if (days <= 120) return 1.1;
  if (days <= 180) return 1.0;
  if (days <= 270) return 0.95; // Долгие проекты немного дешевле
  return 0.9; // Очень долгие проекты
}

export function calculateQuote(params: QuoteCalculatorParams): QuoteCalculationResult {
  const {
    buildingCount,
    courtyardComplexity,
    environmentComplexity,
    facadeComplexity,
    territoryArea,
    projectDuration,
    baseCost,
  } = params;

  // Вычисляем коэффициенты
  const buildingMultiplier = getBuildingMultiplier(buildingCount);
  const courtyardMultiplier = COMPLEXITY_MULTIPLIERS[courtyardComplexity];
  const environmentMultiplier = COMPLEXITY_MULTIPLIERS[environmentComplexity];
  const facadeMultiplier = COMPLEXITY_MULTIPLIERS[facadeComplexity];
  const territoryMultiplier = getTerritoryMultiplier(territoryArea);
  const durationMultiplier = getDurationMultiplier(projectDuration);

  // Общий коэффициент сложности
  const complexityMultiplier =
    (buildingMultiplier +
      courtyardMultiplier +
      environmentMultiplier +
      facadeMultiplier +
      territoryMultiplier) /
    5;

  // Себестоимость разработки
  const developmentCost = baseCost * complexityMultiplier * durationMultiplier;

  // Накладные расходы (20%)
  const overhead = developmentCost * 0.2;

  // Прибыль (30% от себестоимости + накладные)
  const profit = (developmentCost + overhead) * 0.3;

  // Итоговая стоимость
  const finalCost = developmentCost + overhead + profit;

  return {
    developmentCost: Math.round(developmentCost),
    finalCost: Math.round(finalCost),
    complexityMultiplier,
    calculatedParams: {
      buildingMultiplier,
      courtyardMultiplier,
      environmentMultiplier,
      facadeMultiplier,
      territoryMultiplier,
      durationMultiplier,
    },
  };
}







