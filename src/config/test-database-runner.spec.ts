import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  executeTestDatabaseRunner,
  type TestDatabaseRunnerDependencies,
} from './test-database-target.js';

const exactTestEnvironment: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '5433',
  DB_NAME: 'studio_scheduler_test_db',
  DB_SCHEMA: 'public',
};

describe('Jest test database runner safety', () => {
  const temporaryDirectories: string[] = [];

  afterEach(() => {
    for (const directory of temporaryDirectories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function createEnvFile(
    override: Partial<Record<keyof NodeJS.ProcessEnv, string>> = {},
  ): string {
    const directory = mkdtempSync(join(tmpdir(), 'jest-runner-safety-'));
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

  function createExternalOperationDoubles(): {
    dependencies: TestDatabaseRunnerDependencies;
    calls: string[];
  } {
    const calls: string[] = [];

    return {
      dependencies: {
        startDatabase: () => {
          calls.push('startDatabase');
        },
        waitForDatabase: () => {
          calls.push('waitForDatabase');
          return Promise.resolve();
        },
        runJest: () => {
          calls.push('runJest');
          return 0;
        },
        stopDatabase: () => {
          calls.push('stopDatabase');
        },
      },
      calls,
    };
  }

  function expectNoExternalOperations(calls: string[]): void {
    expect(calls).toEqual([]);
  }

  it('blocks external operations when NODE_ENV is not test', async () => {
    const { dependencies, calls } = createExternalOperationDoubles();

    await expect(
      executeTestDatabaseRunner(
        { ...exactTestEnvironment, NODE_ENV: 'development' },
        dependencies,
        createEnvFile(),
      ),
    ).rejects.toThrow('NODE_ENV=test');
    expectNoExternalOperations(calls);
  });

  it.each([
    ['host', { DB_HOST: 'localhost' }],
    ['port', { DB_PORT: '5432' }],
    ['database', { DB_NAME: 'studio_scheduler_test_db_copy' }],
    ['schema', { DB_SCHEMA: 'unsafe' }],
  ])(
    'blocks external operations when the test %s is incorrect',
    async (field, override) => {
      const { dependencies, calls } = createExternalOperationDoubles();

      await expect(
        executeTestDatabaseRunner(
          { ...exactTestEnvironment },
          dependencies,
          createEnvFile(override),
        ),
      ).rejects.toThrow(field);
      expectNoExternalOperations(calls);
    },
  );

  it('blocks external operations when .env.test changes NODE_ENV', async () => {
    const { dependencies, calls } = createExternalOperationDoubles();

    await expect(
      executeTestDatabaseRunner(
        { ...exactTestEnvironment },
        dependencies,
        createEnvFile({ NODE_ENV: 'development' }),
      ),
    ).rejects.toThrow('NODE_ENV=test');
    expectNoExternalOperations(calls);
  });

  it('continues with external operations for the exact test target', async () => {
    const calls: string[] = [];
    const dependencies: TestDatabaseRunnerDependencies = {
      startDatabase: () => calls.push('startDatabase'),
      waitForDatabase: () => {
        calls.push('waitForDatabase');
        return Promise.resolve();
      },
      runJest: () => {
        calls.push('runJest');
        return 0;
      },
      stopDatabase: () => calls.push('stopDatabase'),
    };

    await expect(
      executeTestDatabaseRunner(
        { ...exactTestEnvironment },
        dependencies,
        createEnvFile(),
      ),
    ).resolves.toBe(0);
    expect(calls).toEqual([
      'startDatabase',
      'waitForDatabase',
      'runJest',
      'stopDatabase',
    ]);
  });
});
