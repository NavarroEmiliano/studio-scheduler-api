import 'reflect-metadata';
import { globSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { DataSourceOptions } from 'typeorm';
import type { EnvironmentVariables } from './env.validation.js';
import { SnakeNamingStrategy } from 'typeorm-naming-strategy';

const root = resolve(import.meta.dirname, '..');
const extension = extname(import.meta.filename);

async function loadClasses(pattern: string) {
  const files = globSync(pattern, { cwd: root }).sort();
  const exports: unknown[] = [];

  for (const file of files) {
    const moduleExports = (await import(
      pathToFileURL(join(root, file)).href
    )) as Record<string, unknown>;

    exports.push(...Object.values(moduleExports));
  }

  return exports.filter((value) => typeof value === 'function');
}

const entities = await loadClasses(`**/*.entity${extension}`);
const migrations = await loadClasses(`db/migrations/*${extension}`);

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
    entities,
    migrations,
    synchronize: false,
    namingStrategy: new SnakeNamingStrategy(),
  };
}
