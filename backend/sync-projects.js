// Скрипт для синхронизации проектов из локальной SQLite в PostgreSQL (Supabase)
import Database from 'better-sqlite3';
import pkg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';
import fs from 'fs';

const { Pool } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Подключение к локальной SQLite базе
const sqliteDb = new Database(path.join(__dirname, 'database.db'));

// Загружаем переменные окружения из .env.local если есть
try {
  const envFile = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envFile)) {
    const envContent = fs.readFileSync(envFile, 'utf-8');
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();
        // Убираем кавычки если есть
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        process.env[key] = value;
      }
    });
  }
} catch (e) {
  // Игнорируем ошибки загрузки .env
}

// Подключение к PostgreSQL (Supabase)
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;

if (!DATABASE_URL) {
  console.error('❌ Ошибка: DATABASE_URL не установлен!');
  console.log('Установите переменную окружения DATABASE_URL с connection string от Supabase');
  process.exit(1);
}

const isSupabase = DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('supabase');
const poolConfig = {
  connectionString: DATABASE_URL,
};

if (isSupabase) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

const pgPool = new Pool(poolConfig);

async function syncProjects() {
  try {
    console.log('🔄 Начинаю синхронизацию проектов...\n');

    // Получаем все проекты из SQLite
    const localProjects = sqliteDb.prepare('SELECT * FROM projects').all();
    console.log(`📦 Найдено проектов в локальной БД: ${localProjects.length}`);

    if (localProjects.length === 0) {
      console.log('⚠️  В локальной БД нет проектов для синхронизации');
      return;
    }

    // Подключаемся к PostgreSQL
    const client = await pgPool.connect();
    console.log('✅ Подключено к PostgreSQL (Supabase)\n');

    let imported = 0;
    let updated = 0;
    let errors = 0;

    for (const project of localProjects) {
      try {
        // Проверяем, существует ли проект в PostgreSQL
        const existing = await client.query(
          'SELECT id FROM projects WHERE token = $1',
          [project.token]
        );

        if (existing.rows.length > 0) {
          // Обновляем существующий проект
          await client.query(
            `UPDATE projects SET
              status = $1,
              "clientName" = $2,
              company = $3,
              city = $4,
              phone = $5,
              email = $6,
              "directionId" = $7,
              "projectTitle" = $8,
              "mainRequestText" = $9,
              "selectedFunctions" = $10,
              pricing = $11,
              attachments = $12,
              "createdAt" = $13,
              "updatedAt" = $14
            WHERE token = $15`,
            [
              project.status,
              project.clientName,
              project.company,
              project.city,
              project.phone,
              project.email,
              project.directionId,
              project.projectTitle,
              project.mainRequestText,
              project.selectedFunctions,
              project.pricing,
              project.attachments,
              project.createdAt,
              project.updatedAt,
              project.token
            ]
          );
          updated++;
          console.log(`  ✅ Обновлен: ${project.projectTitle || project.token}`);
        } else {
          // Вставляем новый проект
          await client.query(
            `INSERT INTO projects (
              id, token, status, "clientName", company, city, phone, email,
              "directionId", "projectTitle", "mainRequestText", "selectedFunctions",
              pricing, attachments, "createdAt", "updatedAt"
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
              project.id,
              project.token,
              project.status,
              project.clientName,
              project.company,
              project.city,
              project.phone,
              project.email,
              project.directionId,
              project.projectTitle,
              project.mainRequestText,
              project.selectedFunctions,
              project.pricing,
              project.attachments,
              project.createdAt,
              project.updatedAt
            ]
          );
          imported++;
          console.log(`  ➕ Импортирован: ${project.projectTitle || project.token}`);
        }
      } catch (error) {
        errors++;
        console.error(`  ❌ Ошибка при синхронизации проекта ${project.token}:`, error.message);
      }
    }

    client.release();

    console.log('\n📊 Результаты синхронизации:');
    console.log(`  ➕ Импортировано новых: ${imported}`);
    console.log(`  ✅ Обновлено существующих: ${updated}`);
    console.log(`  ❌ Ошибок: ${errors}`);
    console.log(`  📦 Всего обработано: ${localProjects.length}\n`);

    if (errors === 0) {
      console.log('✅ Синхронизация завершена успешно!');
    } else {
      console.log('⚠️  Синхронизация завершена с ошибками');
    }
  } catch (error) {
    console.error('❌ Критическая ошибка:', error);
  } finally {
    await pgPool.end();
    sqliteDb.close();
  }
}

// Запускаем синхронизацию
syncProjects();


import pkg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';
import fs from 'fs';

const { Pool } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Подключение к локальной SQLite базе
const sqliteDb = new Database(path.join(__dirname, 'database.db'));

// Загружаем переменные окружения из .env.local если есть
try {
  const envFile = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envFile)) {
    const envContent = fs.readFileSync(envFile, 'utf-8');
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();
        // Убираем кавычки если есть
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        process.env[key] = value;
      }
    });
  }
} catch (e) {
  // Игнорируем ошибки загрузки .env
}

// Подключение к PostgreSQL (Supabase)
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;

if (!DATABASE_URL) {
  console.error('❌ Ошибка: DATABASE_URL не установлен!');
  console.log('Установите переменную окружения DATABASE_URL с connection string от Supabase');
  process.exit(1);
}

const isSupabase = DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('supabase');
const poolConfig = {
  connectionString: DATABASE_URL,
};

if (isSupabase) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

const pgPool = new Pool(poolConfig);

async function syncProjects() {
  try {
    console.log('🔄 Начинаю синхронизацию проектов...\n');

    // Получаем все проекты из SQLite
    const localProjects = sqliteDb.prepare('SELECT * FROM projects').all();
    console.log(`📦 Найдено проектов в локальной БД: ${localProjects.length}`);

    if (localProjects.length === 0) {
      console.log('⚠️  В локальной БД нет проектов для синхронизации');
      return;
    }

    // Подключаемся к PostgreSQL
    const client = await pgPool.connect();
    console.log('✅ Подключено к PostgreSQL (Supabase)\n');

    let imported = 0;
    let updated = 0;
    let errors = 0;

    for (const project of localProjects) {
      try {
        // Проверяем, существует ли проект в PostgreSQL
        const existing = await client.query(
          'SELECT id FROM projects WHERE token = $1',
          [project.token]
        );

        if (existing.rows.length > 0) {
          // Обновляем существующий проект
          await client.query(
            `UPDATE projects SET
              status = $1,
              "clientName" = $2,
              company = $3,
              city = $4,
              phone = $5,
              email = $6,
              "directionId" = $7,
              "projectTitle" = $8,
              "mainRequestText" = $9,
              "selectedFunctions" = $10,
              pricing = $11,
              attachments = $12,
              "createdAt" = $13,
              "updatedAt" = $14
            WHERE token = $15`,
            [
              project.status,
              project.clientName,
              project.company,
              project.city,
              project.phone,
              project.email,
              project.directionId,
              project.projectTitle,
              project.mainRequestText,
              project.selectedFunctions,
              project.pricing,
              project.attachments,
              project.createdAt,
              project.updatedAt,
              project.token
            ]
          );
          updated++;
          console.log(`  ✅ Обновлен: ${project.projectTitle || project.token}`);
        } else {
          // Вставляем новый проект
          await client.query(
            `INSERT INTO projects (
              id, token, status, "clientName", company, city, phone, email,
              "directionId", "projectTitle", "mainRequestText", "selectedFunctions",
              pricing, attachments, "createdAt", "updatedAt"
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
              project.id,
              project.token,
              project.status,
              project.clientName,
              project.company,
              project.city,
              project.phone,
              project.email,
              project.directionId,
              project.projectTitle,
              project.mainRequestText,
              project.selectedFunctions,
              project.pricing,
              project.attachments,
              project.createdAt,
              project.updatedAt
            ]
          );
          imported++;
          console.log(`  ➕ Импортирован: ${project.projectTitle || project.token}`);
        }
      } catch (error) {
        errors++;
        console.error(`  ❌ Ошибка при синхронизации проекта ${project.token}:`, error.message);
      }
    }

    client.release();

    console.log('\n📊 Результаты синхронизации:');
    console.log(`  ➕ Импортировано новых: ${imported}`);
    console.log(`  ✅ Обновлено существующих: ${updated}`);
    console.log(`  ❌ Ошибок: ${errors}`);
    console.log(`  📦 Всего обработано: ${localProjects.length}\n`);

    if (errors === 0) {
      console.log('✅ Синхронизация завершена успешно!');
    } else {
      console.log('⚠️  Синхронизация завершена с ошибками');
    }
  } catch (error) {
    console.error('❌ Критическая ошибка:', error);
  } finally {
    await pgPool.end();
    sqliteDb.close();
  }
}

// Запускаем синхронизацию
syncProjects();