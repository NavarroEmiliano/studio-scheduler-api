import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadAndValidateTestDatabaseEnvironment } from './test-database-target.js';

const validTestEnvironment: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '5433',
  DB_NAME: 'studio_scheduler_test_db',
  DB_SCHEMA: 'public',
};

describe('test database environment loading', () => {
  const temporaryDirectories: string[] = [];

  afterEach(() => {
    for (const directory of temporaryDirectories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function createEnvFile(nodeEnvironment: string): string {
    const directory = mkdtempSync(join(tmpdir(), 'studio-scheduler-test-env-'));
    const envFilePath = join(directory, '.env.test');
    temporaryDirectories.push(directory);
    writeFileSync(
      envFilePath,
      [
        `NODE_ENV=${nodeEnvironment}`,
        'DB_HOST=127.0.0.1',
        'DB_PORT=5433',
        'DB_NAME=studio_scheduler_test_db',
        'DB_SCHEMA=public',
      ].join('\n'),
    );
    return envFilePath;
  }

  it('accepts NODE_ENV=test before and after loading .env.test', () => {
    const environment = { ...validTestEnvironment };

    expect(() =>
      loadAndValidateTestDatabaseEnvironment(
        environment,
        createEnvFile('test'),
      ),
    ).not.toThrow();
    expect(environment.NODE_ENV).toBe('test');
  });

  it('rejects a non-test environment before loading .env.test', () => {
    expect(() =>
      loadAndValidateTestDatabaseEnvironment(
        { ...validTestEnvironment, NODE_ENV: 'development' },
        'file-must-not-be-read.env',
      ),
    ).toThrow('NODE_ENV=test');
  });

  it('rejects .env.test when it changes NODE_ENV to development', () => {
    expect(() =>
      loadAndValidateTestDatabaseEnvironment(
        { ...validTestEnvironment },
        createEnvFile('development'),
      ),
    ).toThrow('NODE_ENV=test');
  });
});
