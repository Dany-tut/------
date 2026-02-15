// Catch-all для всех /api/* — передаёт запросы в Express
import app from '../backend/server.js';

export default async (req, res) => {
  return app(req, res);
};
