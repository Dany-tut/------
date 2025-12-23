// Направления проекта
export type ProductDirection = {
  id: string;
  title: string;
  description: string;
  previewMedia?: string; // URL изображения/GIF/видео
};

// Категории функционала
export type FunctionCategory = 'base' | 'interface' | 'interiors' | 'equipment' | 'addons';

// Теги для фильтрации
export type FunctionTag = 'presentation' | 'show' | 'sale';

// Элемент функционала/услуги
export type FunctionItem = {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  category: FunctionCategory;
  tags: FunctionTag[];
  priceRub: number;
  previewMedia?: string; // URL изображения/GIF/видео
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

// Статус проекта
export type ProjectStatus = 'draft' | 'sent' | 'in_work' | 'won' | 'lost' | 'quote' | 'contract';

// Выбранная функция в корзине
export type SelectedFunction = {
  functionId: string;
  qty: number;
};

// Прикрепленный файл
export type AttachmentFile = {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
};

// Расчеты себестоимости для КП
export type CostCalculation = {
  // Себестоимость продукта
  productCost: number;
  // Накладные расходы (в %)
  overheadPercent: number;
  // Накладные расходы (в рублях)
  overheadAmount: number;
  // Прибыль (в %)
  profitPercent: number;
  // Прибыль (в рублях)
  profitAmount: number;
  // Итоговая стоимость для клиента
  finalPrice: number;
  // Маржинальность (в %)
  marginPercent: number;
};

// Заявка/проект
export type ProjectRequest = {
  id?: string;
  token: string;
  createdAt?: string;
  updatedAt?: string;
  status: ProjectStatus;
  clientName: string;
  company: string;
  city: string;
  phone: string;
  email: string;
  directionId: string;
  projectTitle: string;
  mainRequestText: string;
  selectedFunctions: SelectedFunction[];
  pricing: {
    subtotal: number;
    reserveEnabled: boolean;
    reservePercent: number;
    reserve?: number;
    discountPercent: number;
    discountRub: number;
    discount?: number;
    total: number;
  };
  attachments: {
    files: AttachmentFile[];
    links: string[];
  };
  // Расчеты себестоимости (для КП)
  costCalculation?: CostCalculation;
};

// Настройки расчета цены
export type PricingSettings = {
  reserveEnabled: boolean;
  reservePercent: number;
  discountPercent: number;
  discountRub: number;
};
