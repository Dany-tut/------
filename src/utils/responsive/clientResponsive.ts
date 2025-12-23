/**
 * Клиентская адаптация для мобильной/ПК версий
 * Используется только в клиентской части
 */

export const CLIENT_BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
  desktop: 1280,
} as const;

export const isClientMobile = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  return (width ?? window.innerWidth) < CLIENT_BREAKPOINTS.mobile;
};

export const isClientTablet = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  const w = width ?? window.innerWidth;
  return w >= CLIENT_BREAKPOINTS.mobile && w < CLIENT_BREAKPOINTS.tablet;
};

export const isClientDesktop = (width?: number): boolean => {
  if (typeof window === 'undefined') return false;
  return (width ?? window.innerWidth) >= CLIENT_BREAKPOINTS.tablet;
};







