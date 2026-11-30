import 'reflect-metadata';
import { DataSource, type QueryRunner } from 'typeorm';
import { loadEnvironment } from '../../config/env.validation.js';
import { createTypeOrmOptions } from '../../config/typeorm.config.js';

const dataSource = new DataSource(createTypeOrmOptions(loadEnvironment()));

interface TableExistsResult {
  table_name: string | null;
}

interface InsertedUser {
  id: string;
  email: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

describe('User SQL constraints', () => {
  let queryRunner: QueryRunner;

  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  beforeEach(async () => {
    queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
  });

  afterEach(async () => {
    try {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
    } finally {
      await queryRunner.release();
    }
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should verify that the users table exists', async () => {
    const result: unknown = await queryRunner.query(
      "SELECT to_regclass('public.users') AS table_name",
    );

    const exists = result as TableExistsResult[];

    expect(exists[0]?.table_name).toBe('users');
  });

  it('should insert a valid user', async () => {
    const result: unknown = await queryRunner.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING *`,
      ['test@example.com', 'hashed-password', 'student'],
    );

    const users = result as InsertedUser[];
    const user = users[0];

    expect(user?.email).toBe('test@example.com');
    expect(user?.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(user?.is_active).toBe(true);
    expect(user?.created_at).toBeInstanceOf(Date);
    expect(user?.updated_at).toBeInstanceOf(Date);
  });

  it('should allow users with different emails', async () => {
    const result: unknown = await queryRunner.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $3, $4), ($2, $3, $4)
       RETURNING email`,
      ['user1@example.com', 'user2@example.com', 'hashed-password', 'student'],
    );

    const users = result as { email: string }[];

    expect(users).toHaveLength(2);
    expect(users.map((user) => user.email)).toEqual([
      'user1@example.com',
      'user2@example.com',
    ]);
  });

  it('should reject duplicate emails', async () => {
    const query = `
      INSERT INTO users (email, password_hash, role)
      VALUES ($1, $2, $3)
    `;

    const values = ['duplicate@test.com', 'password-hashed', 'student'];

    await queryRunner.query(query, values);

    await expect(queryRunner.query(query, values)).rejects.toMatchObject({
      driverError: {
        code: '23505',
      },
    });
  });

  it.each(['email', 'password_hash', 'role', 'is_active'])(
    'should reject NULL in %s',
    async (column) => {
      const query = `
        INSERT INTO users (email, password_hash, role, is_active)
        VALUES ($1, $2, $3, $4)
      `;

      const values: (string | boolean | null)[] = [
        'null-test@example.com',
        'hashed-password',
        'student',
        true,
      ];

      const columns = ['email', 'password_hash', 'role', 'is_active'];

      values[columns.indexOf(column)] = null;

      await expect(queryRunner.query(query, values)).rejects.toMatchObject({
        driverError: {
          code: '23502',
        },
      });
    },
  );

  it('should reject invalid user roles', async () => {
    const query = `
      INSERT INTO users (email, password_hash, role)
      VALUES ($1, $2, $3)
    `;

    const values = [
      'invalid-role@example.com',
      'hashed-password',
      'SUPER_ADMIN',
    ];

    await expect(queryRunner.query(query, values)).rejects.toMatchObject({
      driverError: {
        code: '22P02',
      },
    });
  });

  it('should enforce password_hash max length', async () => {
    const query = `
      INSERT INTO users (email, password_hash, role)
      VALUES ($1, $2, $3)
    `;

    await expect(
      queryRunner.query(query, [
        'length-valid@example.com',
        'a'.repeat(254),
        'student',
      ]),
    ).resolves.toBeDefined();

    await expect(
      queryRunner.query(query, [
        'length-invalid@example.com',
        'a'.repeat(255),
        'student',
      ]),
    ).rejects.toMatchObject({
      driverError: {
        code: '22001',
      },
    });
  });
});
