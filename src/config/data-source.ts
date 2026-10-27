import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { DataSource } from 'typeorm';

import { typeormSharedOptions } from './typeorm.shared.js';

const nodeEnv = process.env.NODE_ENV;

if (nodeEnv !== 'development' && nodeEnv !== 'test') {
  throw new Error('NODE_ENV must be development or test');
}

function readDatabaseConfig(file: string) {
  const env = parseEnv(readFileSync(file, 'utf8'));

  const get = (key: string): string => {
    const value = env[key];

    if (!value) {
      throw new Error(`Missing ${key} in ${file}`);
    }

    return value;
  };

  const port = Number(get('DB_PORT'));

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid DB_PORT in ${file}`);
  }

  return {
    host: get('DB_HOST'),
    port,
    username: get('DB_USER'),
    password: get('DB_PASSWORD'),
    database: get('DB_NAME'),
  };
}

const devConfig = readDatabaseConfig('.env');
const testConfig = readDatabaseConfig('.env.test');

if (
  devConfig.host === testConfig.host &&
  devConfig.port === testConfig.port &&
  devConfig.database === testConfig.database
) {
  throw new Error('DEV and TEST cannot use the same database');
}

const databaseConfig = nodeEnv === 'test' ? testConfig : devConfig;

const AppDataSource = new DataSource({
  type: 'postgres',
  ...databaseConfig,
  ...typeormSharedOptions,
  entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
  migrations: [join(import.meta.dirname, '../migrations/*{.ts,.js}')],
});

export default AppDataSource;
