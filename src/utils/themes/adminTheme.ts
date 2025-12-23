/**
 * Админская тема - изолирована от клиентской
 * Используется только в админской части приложения
 */

export const adminThemeConfig = {
  light: {
    background: '#F9FAFB',
    surface: '#FFFFFF',
    text: '#000000',
    border: '#E5E7EB',
    primary: '#000000',
    secondary: '#6B7280',
    tableHeader: '#F3F4F6',
  },
  dark: {
    background: '#000000',
    surface: '#0A0A0A',
    text: '#FFFFFF',
    border: '#1A1A1A',
    primary: '#FFFFFF',
    secondary: '#9CA3AF',
    tableHeader: '#111111',
  },
} as const;

export type AdminTheme = keyof typeof adminThemeConfig;







