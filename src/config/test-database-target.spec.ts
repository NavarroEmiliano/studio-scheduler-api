import {
  assertExactTestDatabaseTarget,
  TEST_DATABASE_TARGET,
} from './test-database-target.js';

describe('exact PostgreSQL TEST target', () => {
  it('accepts the exact target with NODE_ENV=test', () => {
    expect(() =>
      assertExactTestDatabaseTarget('test', TEST_DATABASE_TARGET),
    ).not.toThrow();
  });

  it('requires NODE_ENV=test even for the exact target', () => {
    expect(() =>
      assertExactTestDatabaseTarget('development', TEST_DATABASE_TARGET),
    ).toThrow('NODE_ENV=test');
  });

  it.each([
    ['host', { host: 'localhost' }],
    ['port', { port: 5432 }],
    ['database', { database: 'studio_scheduler_test_db_copy' }],
    ['schema', { schema: 'test' }],
  ])('rejects a different %s', (field, override) => {
    expect(() =>
      assertExactTestDatabaseTarget('test', {
        ...TEST_DATABASE_TARGET,
        ...override,
      }),
    ).toThrow(field);
  });
});
