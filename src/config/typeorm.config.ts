import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

import type { EnvironmentVariables } from './env.validation.js';
import { SnakeNamingStrategy } from 'typeorm-naming-strategy';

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
    schema: env.DB_SCHEMA,
    entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
    migrations: [join(import.meta.dirname, '../db/migrations/*{.ts,.js}')],
    synchronize: false,
    namingStrategy: new SnakeNamingStrategy(),
  };
}
