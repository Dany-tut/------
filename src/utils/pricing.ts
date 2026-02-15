import type { SelectedFunction, FunctionItem, PricingSettings } from '@/types';

/**
 * Рассчитывает подытог (сумма всех выбранных функций)
 */
export function calculateSubtotal(
  selectedFunctions: SelectedFunction[],
  functions: FunctionItem[]
): number {
  return selectedFunctions.reduce((sum, item) => {
    const func = functions.find((f) => f.id === item.functionId);
    if (!func) return sum;
    return sum + func.priceRub * item.qty;
  }, 0);
}

/**
 * Рассчитывает резерв
 */
export function calculateReserve(
  subtotal: number,
  reserveEnabled: boolean,
  reservePercent: number
): number {
  if (!reserveEnabled) return 0;
  return Math.round(subtotal * (reservePercent / 100));
}

/**
 * Рассчитывает скидку
 * Приоритет: discountRub > discountPercent
 */
export function calculateDiscount(
  subtotal: number,
  discountPercent: number,
  discountRub: number
): number {
  if (discountRub > 0) {
    return discountRub;
  }
  if (discountPercent > 0) {
    return Math.round(subtotal * (discountPercent / 100));
  }
  return 0;
}

/**
 * Рассчитывает итоговую цену
 */
export function calculateTotal(
  subtotal: number,
  reserve: number,
  discount: number
): number {
  return Math.max(0, subtotal + reserve - discount);
}

/**
 * Полный расчет цены
 */
export function calculatePricing(
  selectedFunctions: SelectedFunction[],
  functions: FunctionItem[],
  settings: PricingSettings
): {
  subtotal: number;
  reserve: number;
  discount: number;
  total: number;
} {
  const subtotal = calculateSubtotal(selectedFunctions, functions);
  const reserve = calculateReserve(
    subtotal,
    settings.reserveEnabled,
    settings.reservePercent
  );
  const discount = calculateDiscount(
    subtotal,
    settings.discountPercent,
    settings.discountRub
  );
  const total = calculateTotal(subtotal, reserve, discount);

  return {
    subtotal,
    reserve,
    discount,
    total,
  };
}

/**
 * Форматирует число как цену в рублях (с символом валюты)
 */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Форматирует число с пробелами в тысячах (для полей ввода стоимости)
 */
export function formatPriceThousands(price: number): string {
  return new Intl.NumberFormat('ru-RU', {
    useGrouping: true,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(price);
}
