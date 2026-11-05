import { join } from 'node:path';
import { DataSource } from 'typeorm';

import { loadDatabaseConfig } from './configuration.js';
import { typeormSharedOptions } from './typeorm.shared.js';

const AppDataSource = new DataSource({
  type: 'postgres',
  ...loadDatabaseConfig(),
  ...typeormSharedOptions,
  entities: [join(import.meta.dirname, '../**/*.entity{.ts,.js}')],
  migrations: [join(import.meta.dirname, '../migrations/*{.ts,.js}')],
});

export default AppDataSource;
