// Типы для системы обратной связи по анализу

// Статус проверки анализа
export type AnalysisStatus = 'pending' | 'approved' | 'needs_correction' | 'corrected';

// Обратная связь по анализу
export type AnalysisFeedback = {
  id: string;
  analysisId: string; // ID результата анализа
  status: AnalysisStatus;
  corrections?: {
    // Корректировки по зданиям
    buildings?: Array<{
      buildingId: string;
      corrections: {
        category?: 'building' | 'commercial' | 'playground' | 'sports' | 'social' | 'territory' | 'greenery' | 'other' | 'parking' | 'pool' | 'fountain' | 'park';
        socialType?: 'school' | 'kindergarten';
        color?: {
          primary?: string;
          description?: string;
        };
        height?: {
          floors?: number | { min: number; max: number }; // Поддержка промежутков
          estimatedHeight?: number | { min: number; max: number };
          category?: 'low' | 'medium' | 'high' | 'skyscraper';
        };
        materials?: Array<{
          name: string;
          type: 'facade' | 'roof' | 'window' | 'other';
          description: string;
        }>;
        facadeDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
        courtyardDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
        area?: number | { min: number; max: number }; // Поддержка промежутков
      };
      notes?: string; // Заметки по зданию
    }>;
    // Корректировки по окружению
    environment?: {
      detailLevel?: 'low' | 'medium' | 'high' | 'very_high';
      elements?: string[];
      notes?: string;
    };
    // Общие корректировки
    totalArea?: number;
    buildingCount?: number;
    generalNotes?: string; // Общие заметки
  };
  reviewedBy?: string; // Кто проверил
  reviewedAt?: string; // Когда проверено
  createdAt: string;
  updatedAt: string;
};

// Расчетные показатели на основе таблицы
export type CalculationMetrics = {
  // Базовые показатели
  buildingCount: number;
  courtyardComplexity: 'Просто' | 'Средне' | 'Сложно';
  environmentComplexity: 'Просто' | 'Средне' | 'Сложно';
  facadeComplexity: 'Просто' | 'Средне' | 'Сложно';
  territoryArea: 'до 3 зданий' | '3- 5 зданий' | 'Большая больше 5 зданий' | 'Огромная от 10 Га';
  
  // Расчетные значения (в часах)
  facades: number;
  buildingTransferUE: number; // Перенос и подготовка зданий UE
  landscaping: number; // Благоустройство
  environmentTransferUE: number; // Перенос и настройка в UE
  maf: number; // МАФ
  mafPlacement: number; // Расстановка МАФ
  greening: number; // Озеленение территории
  environment: number; // Окружение
  adjacentLandscaping: number; // Благоустройство прилегающей территории
  interiors: number; // Интерьеры
  interiorTransfer: number; // Перенос интерьеров
  interiorDesign: number; // Дизайн интерьеров
  org: number;
  support: number; // Техподдержка, консультации
  
  // Итоговые значения
  total: number; // ИТОГО
  employees: number; // Сотрудников
  days: number; // Дней
};

