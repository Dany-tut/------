// Конфигурация API URL
// Для локальной разработки используйте localhost
// Для production замените на URL ваших серверов

const isDevelopment = import.meta.env.DEV;

// URL для Backend API (основной сервер)
export const API_URL = import.meta.env.VITE_API_URL || 
  (isDevelopment ? 'http://localhost:3001' : 'https://backend-production.up.railway.app');

// URL для AI Server (сервер автосбора данных)
export const AI_SERVER_URL = import.meta.env.VITE_AI_SERVER_URL || 
  (isDevelopment ? 'http://localhost:3002' : 'https://ai-server-production.up.railway.app');

// Полный URL для API endpoints
export const getApiUrl = (endpoint: string) => {
  return `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
};

// Полный URL для AI Server endpoints
export const getAiServerUrl = (endpoint: string) => {
  return `${AI_SERVER_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
};
