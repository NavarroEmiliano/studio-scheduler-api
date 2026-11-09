import { join } from 'node:path';
import dotenv from 'dotenv';
import { DataSource, type DataSourceOptions } from 'typeorm';

const envFile =
  process.env.NODE_ENV === 'development'
    ? '.env.development'
    : process.env.NODE_ENV === 'test'
      ? '.env.test'
      : '.env';

dotenv.config({ path: envFile, quiet: true });

export const typeOrmConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
  migrations: [join(import.meta.dirname, '../migrations/*{.ts,.js}')],
  synchronize: false,
};

export default new DataSource(typeOrmConfig);
