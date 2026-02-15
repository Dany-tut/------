// Типы для обучающих данных AI ассистента

// Тип обучающего файла
export type TrainingFileType = 'image' | 'pdf' | 'dwg' | 'document';

// Аннотация для обучающего файла
export type TrainingAnnotation = {
  // Информация о зданиях
  buildings?: {
    id: string;
    color: {
      primary: string;
      secondary?: string;
      description: string;
    };
    height: {
      floors: number;
      estimatedHeight: number;
      category: 'low' | 'medium' | 'high' | 'skyscraper';
    };
    materials: Array<{
      name: string;
      type: 'facade' | 'roof' | 'window' | 'other';
      description: string;
    }>;
    facadeDetailLevel: 'low' | 'medium' | 'high' | 'very_high';
    courtyardDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
    area?: number; // м²
  }[];
  
  // Информация об окружении
  environment?: {
    detailLevel: 'low' | 'medium' | 'high' | 'very_high';
    elements: string[];
  };
  
  // Общая информация
  totalArea?: number; // м²
  buildingCount?: number;
  
  // Дополнительные метаданные
  metadata?: {
    [key: string]: any;
  };
};

// Статус проверки обучающих данных
export type ReviewStatus = 'pending' | 'approved' | 'revision' | 'rejected';

// Обучающий файл
export type TrainingData = {
  id: string;
  fileName: string;
  fileType: TrainingFileType;
  fileUrl: string;
  fileSize: number;
  annotation: TrainingAnnotation;
  uploadedBy?: string; // ID пользователя или имя
  uploadedAt: string;
  updatedAt: string;
  tags?: string[]; // Теги для категоризации
  description?: string; // Описание файла
  isActive: boolean; // Активен ли для обучения
  reviewStatus?: ReviewStatus; // Статус проверки: pending (ожидает), approved (проверено), revision (на исправлении), rejected (отклонено)
};

// Статистика обучающих данных
export type TrainingDataStats = {
  totalFiles: number;
  totalImages: number;
  totalPDFs: number;
  totalDWG: number;
  totalBuildings: number;
  averageBuildingsPerFile: number;
  colorDistribution: Record<string, number>; // Распределение цветов
  materialDistribution: Record<string, number>; // Распределение материалов
  heightDistribution: Record<string, number>; // Распределение высотности
};


// Тип обучающего файла
export type TrainingFileType = 'image' | 'pdf' | 'dwg' | 'document';

// Аннотация для обучающего файла
export type TrainingAnnotation = {
  // Информация о зданиях
  buildings?: {
    id: string;
    color: {
      primary: string;
      secondary?: string;
      description: string;
    };
    height: {
      floors: number;
      estimatedHeight: number;
      category: 'low' | 'medium' | 'high' | 'skyscraper';
    };
    materials: Array<{
      name: string;
      type: 'facade' | 'roof' | 'window' | 'other';
      description: string;
    }>;
    facadeDetailLevel: 'low' | 'medium' | 'high' | 'very_high';
    courtyardDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
    area?: number; // м²
  }[];
  
  // Информация об окружении
  environment?: {
    detailLevel: 'low' | 'medium' | 'high' | 'very_high';
    elements: string[];
  };
  
  // Общая информация
  totalArea?: number; // м²
  buildingCount?: number;
  
  // Дополнительные метаданные
  metadata?: {
    [key: string]: any;
  };
};

// Статус проверки обучающих данных
export type ReviewStatus = 'pending' | 'approved' | 'revision' | 'rejected';

// Обучающий файл
export type TrainingData = {
  id: string;
  fileName: string;
  fileType: TrainingFileType;
  fileUrl: string;
  fileSize: number;
  annotation: TrainingAnnotation;
  uploadedBy?: string; // ID пользователя или имя
  uploadedAt: string;
  updatedAt: string;
  tags?: string[]; // Теги для категоризации
  description?: string; // Описание файла
  isActive: boolean; // Активен ли для обучения
  reviewStatus?: ReviewStatus; // Статус проверки: pending (ожидает), approved (проверено), revision (на исправлении), rejected (отклонено)
};

// Статистика обучающих данных
export type TrainingDataStats = {
  totalFiles: number;
  totalImages: number;
  totalPDFs: number;
  totalDWG: number;
  totalBuildings: number;
  averageBuildingsPerFile: number;
  colorDistribution: Record<string, number>; // Распределение цветов
  materialDistribution: Record<string, number>; // Распределение материалов
  heightDistribution: Record<string, number>; // Распределение высотности
};

// Тип обучающего файла
export type TrainingFileType = 'image' | 'pdf' | 'dwg' | 'document';

// Аннотация для обучающего файла
export type TrainingAnnotation = {
  // Информация о зданиях
  buildings?: {
    id: string;
    color: {
      primary: string;
      secondary?: string;
      description: string;
    };
    height: {
      floors: number;
      estimatedHeight: number;
      category: 'low' | 'medium' | 'high' | 'skyscraper';
    };
    materials: Array<{
      name: string;
      type: 'facade' | 'roof' | 'window' | 'other';
      description: string;
    }>;
    facadeDetailLevel: 'low' | 'medium' | 'high' | 'very_high';
    courtyardDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
    area?: number; // м²
  }[];
  
  // Информация об окружении
  environment?: {
    detailLevel: 'low' | 'medium' | 'high' | 'very_high';
    elements: string[];
  };
  
  // Общая информация
  totalArea?: number; // м²
  buildingCount?: number;
  
  // Дополнительные метаданные
  metadata?: {
    [key: string]: any;
  };
};

// Статус проверки обучающих данных
export type ReviewStatus = 'pending' | 'approved' | 'revision' | 'rejected';

// Обучающий файл
export type TrainingData = {
  id: string;
  fileName: string;
  fileType: TrainingFileType;
  fileUrl: string;
  fileSize: number;
  annotation: TrainingAnnotation;
  uploadedBy?: string; // ID пользователя или имя
  uploadedAt: string;
  updatedAt: string;
  tags?: string[]; // Теги для категоризации
  description?: string; // Описание файла
  isActive: boolean; // Активен ли для обучения
  reviewStatus?: ReviewStatus; // Статус проверки: pending (ожидает), approved (проверено), revision (на исправлении), rejected (отклонено)
};

// Статистика обучающих данных
export type TrainingDataStats = {
  totalFiles: number;
  totalImages: number;
  totalPDFs: number;
  totalDWG: number;
  totalBuildings: number;
  averageBuildingsPerFile: number;
  colorDistribution: Record<string, number>; // Распределение цветов
  materialDistribution: Record<string, number>; // Распределение материалов
  heightDistribution: Record<string, number>; // Распределение высотности
};


// Тип обучающего файла
export type TrainingFileType = 'image' | 'pdf' | 'dwg' | 'document';

// Аннотация для обучающего файла
export type TrainingAnnotation = {
  // Информация о зданиях
  buildings?: {
    id: string;
    color: {
      primary: string;
      secondary?: string;
      description: string;
    };
    height: {
      floors: number;
      estimatedHeight: number;
      category: 'low' | 'medium' | 'high' | 'skyscraper';
    };
    materials: Array<{
      name: string;
      type: 'facade' | 'roof' | 'window' | 'other';
      description: string;
    }>;
    facadeDetailLevel: 'low' | 'medium' | 'high' | 'very_high';
    courtyardDetailLevel?: 'low' | 'medium' | 'high' | 'very_high';
    area?: number; // м²
  }[];
  
  // Информация об окружении
  environment?: {
    detailLevel: 'low' | 'medium' | 'high' | 'very_high';
    elements: string[];
  };
  
  // Общая информация
  totalArea?: number; // м²
  buildingCount?: number;
  
  // Дополнительные метаданные
  metadata?: {
    [key: string]: any;
  };
};

// Статус проверки обучающих данных
export type ReviewStatus = 'pending' | 'approved' | 'revision' | 'rejected';

// Обучающий файл
export type TrainingData = {
  id: string;
  fileName: string;
  fileType: TrainingFileType;
  fileUrl: string;
  fileSize: number;
  annotation: TrainingAnnotation;
  uploadedBy?: string; // ID пользователя или имя
  uploadedAt: string;
  updatedAt: string;
  tags?: string[]; // Теги для категоризации
  description?: string; // Описание файла
  isActive: boolean; // Активен ли для обучения
  reviewStatus?: ReviewStatus; // Статус проверки: pending (ожидает), approved (проверено), revision (на исправлении), rejected (отклонено)
};

// Статистика обучающих данных
export type TrainingDataStats = {
  totalFiles: number;
  totalImages: number;
  totalPDFs: number;
  totalDWG: number;
  totalBuildings: number;
  averageBuildingsPerFile: number;
  colorDistribution: Record<string, number>; // Распределение цветов
  materialDistribution: Record<string, number>; // Распределение материалов
  heightDistribution: Record<string, number>; // Распределение высотности
};
