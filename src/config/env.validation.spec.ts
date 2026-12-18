import { Environment, getEnvFilePath, validate } from './env.validation.js';

const validEnvironment = {
  NODE_ENV: Environment.Development,
  PORT: '3000',
  DB_HOST: '127.0.0.1',
  DB_PORT: '5432',
  DB_USER: 'postgres',
  DB_PASSWORD: 'secret-value',
  DB_NAME: 'studio_scheduler_dev_db',
  DB_SCHEMA: 'public',
  JWT_ACCESS_SECRET: 'test-only-secret-not-for-production',
  JWT_ISSUER: 'studio-scheduler-auth-test',
  JWT_AUDIENCE: 'studio-scheduler-api-test',
};

describe('environment validation', () => {
  it('reports a missing variable by name', () => {
    const environment: Record<string, unknown> = { ...validEnvironment };
    delete environment.DB_HOST;

    expect(() => validate(environment)).toThrow('DB_HOST');
  });

  it('rejects an invalid port', () => {
    expect(() => validate({ ...validEnvironment, DB_PORT: '70000' })).toThrow(
      'DB_PORT',
    );
  });

  it('rejects an unknown environment', () => {
    expect(() =>
      validate({ ...validEnvironment, NODE_ENV: 'staging' }),
    ).toThrow('NODE_ENV');
  });

  it('selects .env.test for the test environment', () => {
    expect(getEnvFilePath(Environment.Test)).toBe('.env.test');
  });

  it.each([
    ['host', { DB_HOST: 'localhost' }],
    ['port', { DB_PORT: '5432' }],
    ['database', { DB_NAME: 'studio_scheduler_test_db_copy' }],
    ['schema', { DB_SCHEMA: 'test' }],
  ])('rejects a mismatched test %s', (field, override) => {
    expect(() =>
      validate({
        ...validEnvironment,
        NODE_ENV: Environment.Test,
        DB_HOST: '127.0.0.1',
        DB_PORT: '5433',
        DB_NAME: 'studio_scheduler_test_db',
        ...override,
      }),
    ).toThrow(field);
  });

  it('accepts an isolated test database', () => {
    const environment = validate({
      ...validEnvironment,
      NODE_ENV: Environment.Test,
      DB_HOST: '127.0.0.1',
      DB_PORT: '5433',
      DB_NAME: 'studio_scheduler_test_db',
    });

    expect(environment.DB_NAME).toBe('studio_scheduler_test_db');
    expect(environment.DB_SCHEMA).toBe('public');
  });

  it('uses the effective public schema when DB_SCHEMA is omitted', () => {
    const environment: Record<string, unknown> = { ...validEnvironment };
    delete environment.DB_SCHEMA;

    expect(validate(environment).DB_SCHEMA).toBe('public');
  });

  it('does not include secret values in validation errors', () => {
    let message = '';

    try {
      validate({ ...validEnvironment, DB_PORT: 'invalid' });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).not.toContain(validEnvironment.DB_PASSWORD);
  });
});
