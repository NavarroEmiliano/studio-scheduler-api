import { loadEnvFile } from 'node:process';
import { DataSource } from 'typeorm';
import { join } from 'node:path';
import configuration from './configuration.js';

const nodeEnv = process.env.NODE_ENV;

if (nodeEnv !== 'development' && nodeEnv !== 'test') {
  throw new Error('NODE_ENV must be development or test');
}

loadEnvFile(nodeEnv === 'test' ? '.env.test' : '.env');
const config = configuration();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.name,
  entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
  migrations: [join(import.meta.dirname, '../migrations/*{.ts,.js}')],
  synchronize: false,
  migrationsRun: false,
});

export default AppDataSource;
