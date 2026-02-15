// Направления проекта
export type ProductDirection = {
  id: string;
  title: string;
  description: string;
  previewMedia?: string; // URL изображения/GIF/видео
};

// Категории функционала
export type FunctionCategory = 'base' | 'equipment' | 'addons';

// Подкатегории допов для группировки чипсами
export type AddonGroup = 'extra' | 'interior' | 'environment';

// Теги для фильтрации
export type FunctionTag = 'presentation' | 'show' | 'sale';

// Данные ценообразования для карточки допа (часы, себестоимость, расходы, стоимость продажи)
export type AddonPricing = {
  hoursLabel?: string; // "18 часов", "8 дней", "0", "0.5 / точка"
  costPerPackage?: number; // Стоимость за пакет
  margin30?: number; // Погрешность 30%
  operatingExpenses?: number; // Опер расходы
  preliminaryCost?: number; // Предвар себестоимость
};

// Элемент функционала/услуги
export type FunctionItem = {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  category: FunctionCategory;
  tags: FunctionTag[];
  priceRub: number;
  /** Для допов: часы, себестоимость, расходы — отображаются на карточке */
  addonPricing?: AddonPricing;
  /** Группа допа для фильтра чипсами: Доп функционал / Визуал внутри здания / Визуал окружения */
  addonGroup?: AddonGroup;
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

// История добавления файлов/ссылок
export type AttachmentHistoryItem = {
  id: string;
  type: 'file' | 'link';
  data: AttachmentFile | string; // AttachmentFile для файла, string для ссылки
  addedAt: string;
  addedBy: 'client' | 'admin';
  removedAt?: string;
  removedBy?: 'client' | 'admin';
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
    history?: AttachmentHistoryItem[]; // История добавлений
  };
  // Расчеты себестоимости (для КП)
  costCalculation?: CostCalculation;
  // Выбранный тарифный пакет (приоритет над отдельными функциями)
  selectedPackageId?: string;
};

// Настройки расчета цены
export type PricingSettings = {
  reserveEnabled: boolean;
  reservePercent: number;
  discountPercent: number;
  discountRub: number;
};