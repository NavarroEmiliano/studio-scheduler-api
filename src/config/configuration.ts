import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export type AppEnvironment = 'development' | 'test' | 'production';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

type EnvironmentVariables = Record<string, string | undefined>;

const localEnvFiles = {
  development: '.env',
  test: '.env.test',
} as const;

const loopbackHosts = new Set([
  'localhost',
  'localhost.',
  '127.0.0.1',
  '::1',
  '[::1]',
  '0:0:0:0:0:0:0:1',
]);

function getAppEnvironment(): AppEnvironment {
  const environment = process.env.NODE_ENV;

  if (
    environment !== 'development' &&
    environment !== 'test' &&
    environment !== 'production'
  ) {
    throw new Error(
      'NODE_ENV must be explicitly set to development, test, or production',
    );
  }

  return environment;
}

function readLocalEnvironment(
  environment: Exclude<AppEnvironment, 'production'>,
): EnvironmentVariables {
  const file = localEnvFiles[environment];

  try {
    return parseEnv(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`Unable to read ${file} for NODE_ENV=${environment}`, {
      cause: error,
    });
  }
}

function getRequiredValue(
  variables: EnvironmentVariables,
  key: string,
  environment: AppEnvironment,
): string {
  const value = variables[key]?.trim();

  if (!value) {
    throw new Error(`Missing ${key} for NODE_ENV=${environment}`);
  }

  return value;
}

function getDatabaseConfig(
  variables: EnvironmentVariables,
  environment: AppEnvironment,
): DatabaseConfig {
  const port = Number(getRequiredValue(variables, 'DB_PORT', environment));

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid DB_PORT for NODE_ENV=${environment}`);
  }

  return {
    host: getRequiredValue(variables, 'DB_HOST', environment),
    port,
    username: getRequiredValue(variables, 'DB_USER', environment),
    password: getRequiredValue(variables, 'DB_PASSWORD', environment),
    database: getRequiredValue(variables, 'DB_NAME', environment),
  };
}

function normalizeHost(host: string): string {
  const normalizedHost = host.toLowerCase();

  return loopbackHosts.has(normalizedHost) ? 'loopback' : normalizedHost;
}

function assertTestDatabaseIsIsolated(testDatabase: DatabaseConfig): void {
  const developmentDatabase = getDatabaseConfig(
    readLocalEnvironment('development'),
    'development',
  );
  const usesDevelopmentDatabase =
    normalizeHost(testDatabase.host) ===
      normalizeHost(developmentDatabase.host) &&
    testDatabase.port === developmentDatabase.port &&
    testDatabase.database === developmentDatabase.database;

  if (usesDevelopmentDatabase) {
    throw new Error('TEST and DEV cannot use the same database');
  }
}

export function loadDatabaseConfig(): DatabaseConfig {
  const environment = getAppEnvironment();
  const variables =
    environment === 'production'
      ? process.env
      : readLocalEnvironment(environment);
  const database = getDatabaseConfig(variables, environment);

  if (environment === 'test') {
    assertTestDatabaseIsIsolated(database);
  }

  return database;
}

function getApplicationPort(): number {
  const value = process.env.PORT;

  if (value === undefined) {
    return 3000;
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT for NODE_ENV=${getAppEnvironment()}`);
  }

  return port;
}

export default () => ({
  port: getApplicationPort(),
  database: loadDatabaseConfig(),
});
