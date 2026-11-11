import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

import type { EnvironmentVariables } from './env.validation.js';

export function createTypeOrmOptions(
  env: EnvironmentVariables,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
    migrations: [join(import.meta.dirname, '../migrations/*{.ts,.js}')],
    synchronize: false,
  };
}
