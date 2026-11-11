import { Environment, getEnvFilePath, validate } from './env.validation.js';

const validEnvironment = {
  NODE_ENV: Environment.Development,
  PORT: '3000',
  DB_HOST: '127.0.0.1',
  DB_PORT: '5432',
  DB_USER: 'postgres',
  DB_PASSWORD: 'secret-value',
  DB_NAME: 'studio_scheduler_dev_db',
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

  it('rejects a development database in the test environment', () => {
    expect(() =>
      validate({ ...validEnvironment, NODE_ENV: Environment.Test }),
    ).toThrow('DB_NAME');
  });

  it('accepts an isolated test database', () => {
    const environment = validate({
      ...validEnvironment,
      NODE_ENV: Environment.Test,
      DB_PORT: '5433',
      DB_NAME: 'studio_scheduler_test_db',
    });

    expect(environment.DB_NAME).toBe('studio_scheduler_test_db');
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
