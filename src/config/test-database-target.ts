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

export function assertExactTestDatabaseTarget(
  nodeEnvironment: unknown,
  target: DatabaseTarget,
): void {
  if (nodeEnvironment !== 'test') {
    throw new Error('Test database operations require NODE_ENV=test');
  }

  const mismatches = (
    Object.keys(TEST_DATABASE_TARGET) as (keyof DatabaseTarget)[]
  ).filter((key) => target[key] !== TEST_DATABASE_TARGET[key]);

  if (mismatches.length > 0) {
    throw new Error(
      `PostgreSQL TEST target mismatch: ${mismatches.join(', ')}`,
    );
  }
}
