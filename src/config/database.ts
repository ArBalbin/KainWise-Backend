import 'dotenv/config';
import { DataSourceOptions } from 'typeorm';
import { ENTITIES } from '../entities';

/** Shared by the Nest app and the seed script. Schema is managed by database/schema.sql (synchronize: false). */
export const dbOptions = (): DataSourceOptions => ({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'kainwise',
  // Cloud MySQL (Aiven) needs SSL. DB_CA is unset for local MySQL.
  ssl: process.env.DB_CA
    ? { ca: process.env.DB_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true }
    : undefined,
  entities: ENTITIES,
  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',
  timezone: 'local', // Node + MySQL on the same machine share the PH clock
  charset: 'utf8mb4',
});