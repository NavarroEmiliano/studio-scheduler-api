import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  runGuardedTestMigration,
  type TestMigrationCommand,
  type TestMigrationRunnerDependencies,
} from './test-migration-runner.js';

const exactTestEnvironment: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '5433',
  DB_NAME: 'studio_scheduler_test_db',
  DB_SCHEMA: 'public',
};

describe('guarded TEST migrations', () => {
  const temporaryDirectories: string[] = [];

  afterEach(() => {
    for (const directory of temporaryDirectories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function createEnvFile(
    override: Partial<Record<keyof NodeJS.ProcessEnv, string>> = {},
  ): string {
    const directory = mkdtempSync(join(tmpdir(), 'test-migration-guard-'));
    const envFilePath = join(directory, '.env.test');
    const environment = { ...exactTestEnvironment, ...override };
    temporaryDirectories.push(directory);
    writeFileSync(
      envFilePath,
      Object.entries(environment)
        .map(([key, value]) => `${key}=${value}`)
        .join('\n'),
    );
    return envFilePath;
  }

  function createTypeOrmDouble(exitCode = 0): {
    dependencies: TestMigrationRunnerDependencies;
    calls: TestMigrationCommand[];
    errors: unknown[];
  } {
    const calls: TestMigrationCommand[] = [];
    const errors: unknown[] = [];

    return {
      dependencies: {
        runTypeOrm: (command) => {
          calls.push(command);
          return exitCode;
        },
        reportError: (error) => errors.push(error),
      },
      calls,
      errors,
    };
  }

  function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  it('rejects an incorrect NODE_ENV before reading .env.test', () => {
    const { dependencies, calls, errors } = createTypeOrmDouble();

    const exitCode = runGuardedTestMigration(
      { ...exactTestEnvironment, NODE_ENV: 'development' },
      'migration:run',
      dependencies,
      'file-must-not-be-read.env',
    );

    expect(exitCode).toBe(1);
    expect(calls).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(getErrorMessage(errors[0])).toContain('NODE_ENV=test');
  });

  it.each([
    ['host', { DB_HOST: 'localhost' }],
    ['port', { DB_PORT: '5432' }],
    ['database', { DB_NAME: 'studio_scheduler_test_db_copy' }],
    ['schema', { DB_SCHEMA: 'unsafe' }],
  ])(
    'rejects an incorrect TEST %s without invoking TypeORM',
    (field, override) => {
      const { dependencies, calls, errors } = createTypeOrmDouble();

      const exitCode = runGuardedTestMigration(
        { ...exactTestEnvironment },
        'migration:run',
        dependencies,
        createEnvFile(override),
      );

      expect(exitCode).toBe(1);
      expect(calls).toEqual([]);
      expect(getErrorMessage(errors[0])).toContain(field);
    },
  );

  it('rejects an unsafe NODE_ENV change in .env.test', () => {
    const { dependencies, calls } = createTypeOrmDouble();

    const exitCode = runGuardedTestMigration(
      { ...exactTestEnvironment },
      'migration:revert',
      dependencies,
      createEnvFile({ NODE_ENV: 'production' }),
    );

    expect(exitCode).toBe(1);
    expect(calls).toEqual([]);
  });

  it.each(['migration:run', 'migration:revert'] as const)(
    'accepts the exact TEST target for %s',
    (command) => {
      const { dependencies, calls, errors } = createTypeOrmDouble();

      const exitCode = runGuardedTestMigration(
        { ...exactTestEnvironment },
        command,
        dependencies,
        createEnvFile(),
      );

      expect(exitCode).toBe(0);
      expect(calls).toEqual([command]);
      expect(errors).toEqual([]);
    },
  );

  it('propagates a non-zero TypeORM exit code', () => {
    const { dependencies, calls, errors } = createTypeOrmDouble(7);

    const exitCode = runGuardedTestMigration(
      { ...exactTestEnvironment },
      'migration:run',
      dependencies,
      createEnvFile(),
    );

    expect(exitCode).toBe(7);
    expect(calls).toEqual(['migration:run']);
    expect(errors).toEqual([]);
  });

  it('returns exit code 1 when the TypeORM process cannot start', () => {
    const processError = new Error('spawn failed');
    const reportedErrors: unknown[] = [];
    const dependencies: TestMigrationRunnerDependencies = {
      runTypeOrm: () => {
        throw processError;
      },
      reportError: (error) => reportedErrors.push(error),
    };

    expect(
      runGuardedTestMigration(
        { ...exactTestEnvironment },
        'migration:run',
        dependencies,
        createEnvFile(),
      ),
    ).toBe(1);
    expect(reportedErrors).toEqual([processError]);
  });

  it('routes both TEST package scripts through the guard', () => {
    const packageJson = JSON.parse(
      readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };

    expect(packageJson.scripts['migration:run:test']).toContain(
      'guard-test-migration.mjs migration:run',
    );
    expect(packageJson.scripts['migration:revert:test']).toContain(
      'guard-test-migration.mjs migration:revert',
    );
  });
});
