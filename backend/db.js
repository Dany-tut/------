// Database adapter для работы с PostgreSQL (Supabase) или SQLite (локально)
import pkg from 'pg';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const { Pool } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Определяем, используем ли PostgreSQL или SQLite
// Vercel предоставляет POSTGRES_URL для Supabase
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
const USE_POSTGRES = !!DATABASE_URL;

// Для Supabase отключаем проверку SSL сертификата на уровне Node.js
if (USE_POSTGRES && DATABASE_URL && (DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('supabase'))) {
  const originalCreateSecureContext = https.createSecureContext;
  https.createSecureContext = function(options) {
    if (options && options.rejectUnauthorized === false) {
      return originalCreateSecureContext.call(this, { ...options, rejectUnauthorized: false });
    }
    return originalCreateSecureContext.call(this, options);
  };
}

let db;

if (USE_POSTGRES) {
  // PostgreSQL через Supabase
  // Для Supabase нужно отключить проверку SSL сертификата (для теста)
  const isSupabase = DATABASE_URL && (DATABASE_URL.includes('supabase.co') || DATABASE_URL.includes('supabase'));
  
  const poolConfig = {
    connectionString: DATABASE_URL,
  };
  
  // SSL настройки для Supabase
  // Можно включить проверку сертификата через переменную окружения SSL_REJECT_UNAUTHORIZED=true
  // По умолчанию для Supabase проверка отключена (для совместимости)
  // Для production рекомендуется включить проверку (SSL_REJECT_UNAUTHORIZED=true)
  if (isSupabase) {
    const enableSSLVerification = process.env.SSL_REJECT_UNAUTHORIZED === 'true';
    poolConfig.ssl = { 
      rejectUnauthorized: enableSSLVerification // true = проверять сертификат, false = не проверять
    };
    console.log('SSL verification:', enableSSLVerification ? 'ENABLED (secure)' : 'DISABLED (for compatibility)');
  }
  
  console.log('Creating PostgreSQL pool. Supabase:', isSupabase, 'SSL:', poolConfig.ssl);
  
  const pool = new Pool(poolConfig);
  
  // Обработка ошибок подключения
  pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client', err);
  });

  // Адаптер для совместимости с SQLite API
  db = {
    pool,
    async exec(sql) {
      const client = await pool.connect();
      try {
        await client.query(sql);
      } finally {
        client.release();
      }
    },
    prepare(sql) {
      return {
        async all(...params) {
          const client = await pool.connect();
          try {
            // Конвертируем SQLite синтаксис ? в PostgreSQL $1, $2, ...
            let pgSql = sql;
            if (params.length > 0) {
              let paramIndex = 1;
              pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
            }
            const result = await client.query(pgSql, params.length > 0 ? params : undefined);
            return result.rows || [];
          } catch (error) {
            console.error('Database query error:', error);
            throw error;
          } finally {
            client.release();
          }
        },
        async run(...params) {
          const client = await pool.connect();
          try {
            // Конвертируем SQLite синтаксис ? в PostgreSQL $1, $2, ...
            let pgSql = sql;
            if (params.length > 0) {
              let paramIndex = 1;
              pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
            }
            const result = await client.query(pgSql, params.length > 0 ? params : undefined);
            return { lastInsertRowid: result.rows[0]?.id, changes: result.rowCount };
          } catch (error) {
            console.error('Database query error:', error);
            throw error;
          } finally {
            client.release();
          }
        },
        async get(...params) {
          const client = await pool.connect();
          try {
            // Конвертируем SQLite синтаксис ? в PostgreSQL $1, $2, ...
            let pgSql = sql;
            if (params.length > 0) {
              let paramIndex = 1;
              pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
            }
            const result = await client.query(pgSql, params.length > 0 ? params : undefined);
            return result.rows[0] || null;
          } catch (error) {
            console.error('Database query error:', error);
            throw error;
          } finally {
            client.release();
          }
        },
      };
    },
    async query(sql, params) {
      const client = await pool.connect();
      try {
        const result = await client.query(sql, params);
        return result.rows;
      } finally {
        client.release();
      }
    },
  };
} else {
  // SQLite для локальной разработки
  db = new Database(path.join(__dirname, 'database.db'));
}

export default db;
export { USE_POSTGRES };