import { DataSource } from 'typeorm';
import { loadEnvironment } from '../../src/config/env.validation.js';
import { assertTestNodeEnvironment } from '../../src/config/test-database-target.js';
import { createTypeOrmOptions } from '../../src/config/typeorm.config.js';

export function createTestDataSource() {
  assertTestNodeEnvironment(process.env.NODE_ENV);

  const environment = loadEnvironment();

  const options = createTypeOrmOptions(environment);

  return new DataSource(options);
}
