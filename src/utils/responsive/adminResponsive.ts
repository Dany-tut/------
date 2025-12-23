/**
 * Админская адаптация для мобильной/ПК версий
 * Используется только в админской части
 */

export const ADMIN_BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
  desktop: 1280,
} as const;

export const isAdminMobile = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  return (width ?? window.innerWidth) < ADMIN_BREAKPOINTS.mobile;
};

export const isAdminTablet = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  const w = width ?? window.innerWidth;
  return w >= ADMIN_BREAKPOINTS.mobile && w < ADMIN_BREAKPOINTS.tablet;
};

export const isAdminDesktop = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  return (width ?? window.innerWidth) >= ADMIN_BREAKPOINTS.tablet;
};







