import { loadAndValidateTestDatabaseEnvironment } from './test-database-target.js';

export const TEST_MIGRATION_COMMANDS = [
  'migration:run',
  'migration:revert',
] as const;

export type TestMigrationCommand = (typeof TEST_MIGRATION_COMMANDS)[number];

export interface TestMigrationRunnerDependencies {
  runTypeOrm: (command: TestMigrationCommand) => number;
  reportError: (error: unknown) => void;
}

function assertTestMigrationCommand(
  command: string,
): asserts command is TestMigrationCommand {
  if (!TEST_MIGRATION_COMMANDS.some((allowed) => allowed === command)) {
    throw new Error(`Unsupported TEST migration command: ${command}`);
  }
}

export function executeTestMigration(
  environment: NodeJS.ProcessEnv,
  command: string,
  dependencies: TestMigrationRunnerDependencies,
  envFilePath = '.env.test',
): number {
  assertTestMigrationCommand(command);
  loadAndValidateTestDatabaseEnvironment(environment, envFilePath);

  return dependencies.runTypeOrm(command);
}

export function runGuardedTestMigration(
  environment: NodeJS.ProcessEnv,
  command: string,
  dependencies: TestMigrationRunnerDependencies,
  envFilePath = '.env.test',
): number {
  try {
    return executeTestMigration(
      environment,
      command,
      dependencies,
      envFilePath,
    );
  } catch (error) {
    dependencies.reportError(error);
    return 1;
  }
}
