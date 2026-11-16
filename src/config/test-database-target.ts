import dotenv from 'dotenv';

export interface DatabaseTarget {
  host: string;
  port: number;
  database: string;
  schema: string;
}

export const TEST_DATABASE_TARGET = {
  host: '127.0.0.1',
  port: 5433,
  database: 'studio_scheduler_test_db',
  schema: 'public',
} as const satisfies DatabaseTarget;

export function assertTestNodeEnvironment(nodeEnvironment: unknown): void {
  if (nodeEnvironment !== 'test') {
    throw new Error('Test database operations require NODE_ENV=test');
  }
}

export function assertExactTestDatabaseTarget(
  nodeEnvironment: unknown,
  target: DatabaseTarget,
): void {
  assertTestNodeEnvironment(nodeEnvironment);

  const mismatches = (
    Object.keys(TEST_DATABASE_TARGET) as (keyof DatabaseTarget)[]
  ).filter((key) => target[key] !== TEST_DATABASE_TARGET[key]);

  if (mismatches.length > 0) {
    throw new Error(
      `PostgreSQL TEST target mismatch: ${mismatches.join(', ')}`,
    );
  }
}

export function loadAndValidateTestDatabaseEnvironment(
  environment: NodeJS.ProcessEnv,
  envFilePath = '.env.test',
): void {
  const requestedNodeEnvironment = environment.NODE_ENV;

  assertTestNodeEnvironment(requestedNodeEnvironment);

  dotenv.config({
    path: envFilePath,
    processEnv: environment,
    override: true,
    quiet: true,
  });

  assertExactTestDatabaseTarget(environment.NODE_ENV, {
    host: environment.DB_HOST ?? '',
    port: Number(environment.DB_PORT),
    database: environment.DB_NAME ?? '',
    schema: environment.DB_SCHEMA ?? 'public',
  });
}

export interface TestDatabaseRunnerDependencies {
  startDatabase: () => void;
  waitForDatabase: () => Promise<void>;
  runJest: () => number;
  stopDatabase: () => void;
}

export async function executeTestDatabaseRunner(
  environment: NodeJS.ProcessEnv,
  dependencies: TestDatabaseRunnerDependencies,
  envFilePath = '.env.test',
): Promise<number> {
  loadAndValidateTestDatabaseEnvironment(environment, envFilePath);

  try {
    dependencies.startDatabase();
    await dependencies.waitForDatabase();
    return dependencies.runJest();
  } finally {
    dependencies.stopDatabase();
  }
}
