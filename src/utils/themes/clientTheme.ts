/**
 * Клиентская тема - изолирована от админской
 * Используется только в клиентской части приложения
 */

export const clientThemeConfig = {
  light: {
    background: '#F9FAFB',
    surface: '#FFFFFF',
    text: '#000000',
    border: '#E5E7EB',
    primary: '#000000',
    secondary: '#6B7280',
  },
  dark: {
    background: '#000000',
    surface: '#0A0A0A',
    text: '#FFFFFF',
    border: '#1A1A1A',
    primary: '#FFFFFF',
    secondary: '#9CA3AF',
  },
} as const;

export type ClientTheme = keyof typeof clientThemeConfig;







