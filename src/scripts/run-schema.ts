/**
 * Runs database/schema.sql (creates the `kainwise` DB + all tables).
 * ⚠️ Drops existing tables. Usage: npm run db:schema
 */
import 'dotenv/config';
import { readFileSync } from 'fs';
import { createConnection } from 'mysql2/promise';
import { join } from 'path';

async function main() {
  const dbName = process.env.DB_NAME ?? 'kainwise';
  let sql = readFileSync(join(__dirname, '../../database/schema.sql'), 'utf8');
  if (dbName !== 'kainwise') sql = sql.replace(/\bkainwise\b/g, dbName);

  const conn = await createConnection({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    // Cloud MySQL (Aiven) needs SSL. DB_CA is unset for local MySQL.
    ssl: process.env.DB_CA
      ? { ca: process.env.DB_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true }
      : undefined,
    multipleStatements: true,
  });
  await conn.query(sql);
  await conn.end();
  console.log(`✔ Schema created in database "${dbName}"`);
}

main().catch((e) => {
  console.error('✖ Schema failed:', e.message);
  process.exit(1);
});