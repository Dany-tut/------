// Vercel serverless function wrapper для Express приложения
import app from '../backend/server.js';

// Экспорт handler для Vercel
export default async (req, res) => {
  return app(req, res);
};

