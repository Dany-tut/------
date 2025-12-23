-- SQL скрипт для создания таблиц в Supabase
-- Выполните этот скрипт в Supabase SQL Editor

-- Таблица направлений
CREATE TABLE IF NOT EXISTS directions (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  "previewMedia" TEXT
);

-- Таблица функций
CREATE TABLE IF NOT EXISTS functions (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  "shortDescription" TEXT,
  "fullDescription" TEXT,
  category VARCHAR(50) NOT NULL,
  tags TEXT,
  "priceRub" INTEGER NOT NULL,
  "previewMedia" TEXT,
  "isActive" INTEGER DEFAULT 1,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица проектов
CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(255) PRIMARY KEY,
  token VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'draft',
  "clientName" TEXT,
  company TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  "directionId" TEXT,
  "projectTitle" TEXT,
  "mainRequestText" TEXT,
  "selectedFunctions" TEXT,
  pricing TEXT,
  attachments TEXT,
  "costCalculation" TEXT,
  "calculatorParams" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Создание индексов для оптимизации
CREATE INDEX IF NOT EXISTS idx_projects_token ON projects(token);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_functions_category ON functions(category);
CREATE INDEX IF NOT EXISTS idx_functions_isActive ON functions("isActive");







