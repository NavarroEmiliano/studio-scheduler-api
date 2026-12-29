import type { QueryRunner } from 'typeorm';
import { createTestDataSource } from '../../test/helpers/test-data-source.js';
import { CreateUserTable1795907847248 } from '../db/migrations/1795907847248-create-user-table.js';
import { CreateStudentProfileTable1796876734674 } from '../db/migrations/1796876734674-create-student-profile-table.js';
import { CreateStaffProfileTable1796878882144 } from '../db/migrations/1796878882144-create-staff-profile-table.js';
import { randomUUID } from 'node:crypto';

const userMigration = new CreateUserTable1795907847248();
const studentMigration = new CreateStudentProfileTable1796876734674();
const staffMigration = new CreateStaffProfileTable1796878882144();

const dataSource = createTestDataSource();

type MigrationHistoryRow = {
  id: number;
  timestamp: string;
  name: string;
};

type InsertedUser = {
  id: string;
};

type InsertedProfile = {
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
};

const identityTables = ['users', 'student_profiles', 'staff_profiles'];

describe('Identity migration reversibility', () => {
  let queryRunner: QueryRunner;
  let initialMigrationHistory: MigrationHistoryRow[];

  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();

    const result: unknown = await dataSource.query(
      `SELECT id, timestamp, name FROM migrations ORDER BY id`,
    );

    initialMigrationHistory = result as MigrationHistoryRow[];

    const migrationNames = initialMigrationHistory.map(
      (migration) => migration.name,
    );

    expect(migrationNames).toEqual(
      expect.arrayContaining([
        userMigration.name,
        studentMigration.name,
        staffMigration.name,
      ]),
    );
  });

  beforeEach(async () => {
    queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    for (const table of identityTables) {
      expect(await queryRunner.hasTable(table)).toBe(true);

      const rows: unknown = await queryRunner.query(
        `SELECT id FROM ${table} LIMIT 1`,
      );

      expect(rows).toEqual([]);
    }
  });

  afterEach(async () => {
    if (!queryRunner || queryRunner.isReleased) {
      return;
    }

    try {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      for (const table of identityTables) {
        expect(await queryRunner.hasTable(table)).toBe(true);

        const rows: unknown = await queryRunner.query(
          `SELECT id FROM ${table} LIMIT 1`,
        );

        expect(rows).toEqual([]);
      }

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    } finally {
      await queryRunner.release();
    }
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('Migration down and up', () => {
    it('should remove staff_profiles without changing users or student_profiles', async () => {
      const studentUserResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [`${randomUUID()}@test.com`, 'password_hash', 'student'],
      );

      const studentUsers = studentUserResult as InsertedUser[];

      const staffUserResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [`${randomUUID()}@test.com`, 'password_hash', 'instructor'],
      );

      const staffUsers = staffUserResult as InsertedUser[];

      expect(studentUsers).toHaveLength(1);
      expect(staffUsers).toHaveLength(1);

      await queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [studentUsers[0].id, 'Student', 'Profile'],
      );

      await queryRunner.query(
        `INSERT INTO staff_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [staffUsers[0].id, 'Staff', 'Profile'],
      );

      const originalUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      const originalStudentProfiles: unknown = await queryRunner.query(
        `SELECT * FROM student_profiles ORDER BY id`,
      );

      expect(originalUsers).toHaveLength(2);
      expect(originalStudentProfiles).toHaveLength(1);

      await staffMigration.down(queryRunner);

      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();
      expect(await queryRunner.getTable('users')).toBeDefined();
      expect(await queryRunner.getTable('student_profiles')).toBeDefined();

      const remainingUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      const remainingStudentProfiles: unknown = await queryRunner.query(
        `SELECT * FROM student_profiles ORDER BY id`,
      );

      expect(remainingUsers).toEqual(originalUsers);
      expect(remainingStudentProfiles).toEqual(originalStudentProfiles);

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should restore staff_profiles and its constraints after up', async () => {
      const staffUserResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [`${randomUUID()}@test.com`, 'password_hash', 'instructor'],
      );

      const staffUsers = staffUserResult as InsertedUser[];

      expect(staffUsers).toHaveLength(1);

      await staffMigration.down(queryRunner);

      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();

      await staffMigration.up(queryRunner);

      const staffTable = await queryRunner.getTable('staff_profiles');

      expect(staffTable).toBeDefined();

      expect(staffTable?.columns).toHaveLength(7);

      expect(staffTable?.columns.find((c) => c.name === 'id')).toMatchObject({
        type: 'uuid',
        isNullable: false,
        isGenerated: true,
        generationStrategy: 'uuid',
      });

      expect(
        staffTable?.columns.find((c) => c.name === 'user_id'),
      ).toMatchObject({
        type: 'uuid',
        isNullable: false,
      });

      expect(
        staffTable?.columns.find((c) => c.name === 'first_name'),
      ).toMatchObject({
        type: 'character varying',
        length: '100',
        isNullable: false,
      });

      expect(
        staffTable?.columns.find((c) => c.name === 'last_name'),
      ).toMatchObject({
        type: 'character varying',
        length: '100',
        isNullable: false,
      });

      expect(staffTable?.columns.find((c) => c.name === 'phone')).toMatchObject(
        {
          type: 'character varying',
          length: '30',
          isNullable: true,
        },
      );

      expect(
        staffTable?.columns.find((c) => c.name === 'created_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        isNullable: false,
        default: 'now()',
      });

      expect(
        staffTable?.columns.find((c) => c.name === 'updated_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        isNullable: false,
        default: 'now()',
      });

      const primaryColumns = staffTable?.primaryColumns.map((c) => c.name);

      expect(primaryColumns).toEqual(['id']);

      const uniques = staffTable?.uniques.map((u) => u.columnNames);

      expect(uniques).toContainEqual(['user_id']);

      const foreignKey = staffTable?.foreignKeys.find((fk) =>
        fk.columnNames.includes('user_id'),
      );

      expect(foreignKey).toMatchObject({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'NO ACTION',
      });

      const staffProfileResult: unknown = await queryRunner.query(
        `INSERT INTO staff_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)
         RETURNING user_id, first_name, last_name, phone`,
        [staffUsers[0].id, 'Staff', 'Profile'],
      );

      const staffProfiles = staffProfileResult as InsertedProfile[];

      expect(staffProfiles).toEqual([
        {
          user_id: staffUsers[0].id,
          first_name: 'Staff',
          last_name: 'Profile',
          phone: null,
        },
      ]);

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should restore the original user role enum when reverting StudentProfile', async () => {
      await staffMigration.down(queryRunner);

      const roles = ['admin', 'reception', 'instructor', 'student'];

      for (const role of roles) {
        await queryRunner.query(
          `INSERT INTO users (email, password_hash, role)
           VALUES ($1, $2, $3)`,
          [`${randomUUID()}@test.com`, 'password_hash', role],
        );
      }

      const originalUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      expect(originalUsers).toHaveLength(4);

      const studentResult: unknown = await queryRunner.query(
        `SELECT id FROM users WHERE role = 'student'`,
      );

      const students = studentResult as InsertedUser[];

      expect(students).toHaveLength(1);

      await queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [students[0].id, 'Student', 'Profile'],
      );

      await studentMigration.down(queryRunner);

      expect(await queryRunner.getTable('student_profiles')).toBeUndefined();
      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();
      expect(await queryRunner.getTable('users')).toBeDefined();

      const remainingUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      expect(remainingUsers).toEqual(originalUsers);

      const enumStatus: unknown = await queryRunner.query(`
        SELECT
          to_regtype('public.user_role_enum') IS NOT NULL AS original_exists,
          to_regtype('public.users_role_enum') IS NOT NULL AS current_exists,
          to_regtype('public.user_role_enum_old') IS NOT NULL AS temporary_exists
      `);

      expect(enumStatus).toEqual([
        {
          original_exists: true,
          current_exists: false,
          temporary_exists: false,
        },
      ]);

      const enumValues: unknown = await queryRunner.query(`
        SELECT enumlabel
        FROM pg_enum
        WHERE enumtypid = to_regtype('public.user_role_enum')
        ORDER BY enumlabel
      `);

      expect(enumValues).toEqual([
        { enumlabel: 'admin' },
        { enumlabel: 'instructor' },
        { enumlabel: 'reception' },
        { enumlabel: 'student' },
      ]);

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should recreate StudentProfile and preserve all user roles', async () => {
      await staffMigration.down(queryRunner);

      const roles = ['admin', 'reception', 'instructor', 'student'];

      for (const role of roles) {
        await queryRunner.query(
          `INSERT INTO users (email, password_hash, role)
           VALUES ($1, $2, $3)`,
          [`${randomUUID()}@test.com`, 'password_hash', role],
        );
      }

      const originalUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      expect(originalUsers).toHaveLength(4);

      const studentResult: unknown = await queryRunner.query(
        `SELECT id FROM users WHERE role = 'student'`,
      );

      const students = studentResult as InsertedUser[];

      expect(students).toHaveLength(1);

      await studentMigration.down(queryRunner);

      expect(await queryRunner.getTable('student_profiles')).toBeUndefined();

      await studentMigration.up(queryRunner);

      const studentTable = await queryRunner.getTable('student_profiles');

      expect(studentTable).toBeDefined();
      expect(studentTable?.columns).toHaveLength(7);

      expect(studentTable?.columns.find((c) => c.name === 'id')).toMatchObject({
        type: 'uuid',
        isNullable: false,
        isGenerated: true,
        generationStrategy: 'uuid',
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'user_id'),
      ).toMatchObject({
        type: 'uuid',
        isNullable: false,
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'first_name'),
      ).toMatchObject({
        type: 'character varying',
        length: '100',
        isNullable: false,
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'last_name'),
      ).toMatchObject({
        type: 'character varying',
        length: '100',
        isNullable: false,
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'phone'),
      ).toMatchObject({
        type: 'character varying',
        length: '30',
        isNullable: true,
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'created_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        isNullable: false,
        default: 'now()',
      });

      expect(
        studentTable?.columns.find((c) => c.name === 'updated_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        isNullable: false,
        default: 'now()',
      });

      const primaryColumns = studentTable?.primaryColumns.map((c) => c.name);

      expect(primaryColumns).toEqual(['id']);

      const uniques = studentTable?.uniques.map((u) => u.columnNames);

      expect(uniques).toContainEqual(['user_id']);

      const foreignKey = studentTable?.foreignKeys.find((fk) =>
        fk.columnNames.includes('user_id'),
      );

      expect(foreignKey).toMatchObject({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'NO ACTION',
      });

      const remainingUsers: unknown = await queryRunner.query(
        `SELECT * FROM users ORDER BY id`,
      );

      expect(remainingUsers).toEqual(originalUsers);

      const enumStatus: unknown = await queryRunner.query(`
        SELECT
          to_regtype('public.user_role_enum') IS NOT NULL AS original_exists,
          to_regtype('public.users_role_enum') IS NOT NULL AS current_exists,
          to_regtype('public.user_role_enum_old') IS NOT NULL AS temporary_exists
      `);

      expect(enumStatus).toEqual([
        {
          original_exists: false,
          current_exists: true,
          temporary_exists: false,
        },
      ]);

      const enumValues: unknown = await queryRunner.query(`
        SELECT enumlabel
        FROM pg_enum
        WHERE enumtypid = to_regtype('public.users_role_enum')
        ORDER BY enumlabel
      `);

      expect(enumValues).toEqual([
        { enumlabel: 'admin' },
        { enumlabel: 'instructor' },
        { enumlabel: 'reception' },
        { enumlabel: 'student' },
      ]);

      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();

      const studentProfileResult: unknown = await queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)
         RETURNING user_id, first_name, last_name, phone`,
        [students[0].id, 'Student', 'Profile'],
      );

      const studentProfiles = studentProfileResult as InsertedProfile[];

      expect(studentProfiles).toEqual([
        {
          user_id: students[0].id,
          first_name: 'Student',
          last_name: 'Profile',
          phone: null,
        },
      ]);

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should remove the users table, index and enum without changing migration history', async () => {
      await staffMigration.down(queryRunner);
      await studentMigration.down(queryRunner);

      expect(await queryRunner.getTable('users')).toBeDefined();

      const originalIndex: unknown = await queryRunner.query(`
        SELECT to_regclass('public."IDX_users_email_unique"')
          IS NOT NULL AS index_exists
      `);

      expect(originalIndex).toEqual([{ index_exists: true }]);

      const originalEnum: unknown = await queryRunner.query(`
        SELECT to_regtype('public.user_role_enum')
          IS NOT NULL AS enum_exists
      `);

      expect(originalEnum).toEqual([{ enum_exists: true }]);

      const originalExtensions: unknown = await queryRunner.query(
        `SELECT extname, extversion FROM pg_extension ORDER BY extname`,
      );

      const originalMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(originalMigrationHistory).toEqual(initialMigrationHistory);

      await userMigration.down(queryRunner);

      expect(await queryRunner.getTable('users')).toBeUndefined();
      expect(await queryRunner.getTable('student_profiles')).toBeUndefined();
      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();

      const remainingIndex: unknown = await queryRunner.query(`
        SELECT to_regclass('public."IDX_users_email_unique"')
          IS NOT NULL AS index_exists
      `);

      expect(remainingIndex).toEqual([{ index_exists: false }]);

      const remainingEnums: unknown = await queryRunner.query(`
        SELECT
          to_regtype('public.user_role_enum') IS NOT NULL AS original_exists,
          to_regtype('public.users_role_enum') IS NOT NULL AS current_exists,
          to_regtype('public.user_role_enum_old') IS NOT NULL AS temporary_exists
      `);

      expect(remainingEnums).toEqual([
        {
          original_exists: false,
          current_exists: false,
          temporary_exists: false,
        },
      ]);

      const remainingExtensions: unknown = await queryRunner.query(
        `SELECT extname, extversion FROM pg_extension ORDER BY extname`,
      );

      expect(remainingExtensions).toEqual(originalExtensions);

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should recreate the users table, index and four roles', async () => {
      await staffMigration.down(queryRunner);
      await studentMigration.down(queryRunner);
      await userMigration.down(queryRunner);

      expect(await queryRunner.getTable('users')).toBeUndefined();

      await userMigration.up(queryRunner);

      const userTable = await queryRunner.getTable('users');

      expect(userTable).toBeDefined();
      expect(userTable?.columns).toHaveLength(7);

      expect(userTable?.columns.find((c) => c.name === 'id')).toMatchObject({
        type: 'uuid',
        isGenerated: true,
        generationStrategy: 'uuid',
      });

      expect(userTable?.columns.find((c) => c.name === 'email')).toMatchObject({
        type: 'character varying',
        length: '254',
      });

      expect(
        userTable?.columns.find((c) => c.name === 'password_hash'),
      ).toMatchObject({
        type: 'character varying',
        length: '254',
      });

      expect(userTable?.columns.find((c) => c.name === 'role')).toMatchObject({
        type: 'enum',
      });

      expect(
        userTable?.columns.find((c) => c.name === 'is_active'),
      ).toMatchObject({
        type: 'boolean',
        default: 'true',
      });

      expect(
        userTable?.columns.find((c) => c.name === 'created_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        default: 'now()',
      });

      expect(
        userTable?.columns.find((c) => c.name === 'updated_at'),
      ).toMatchObject({
        type: 'timestamp with time zone',
        default: 'now()',
      });

      expect(userTable?.columns.every((c) => !c.isNullable)).toBe(true);

      const primaryColumns = userTable?.primaryColumns.map((c) => c.name);

      expect(primaryColumns).toEqual(['id']);

      const emailIndex = userTable?.indices.find(
        (index) => index.name === 'IDX_users_email_unique',
      );

      expect(emailIndex?.isUnique).toBe(true);
      expect(emailIndex?.columnNames).toEqual(['email']);

      const enumStatus: unknown = await queryRunner.query(`
        SELECT
          to_regtype('public.user_role_enum') IS NOT NULL AS original_exists,
          to_regtype('public.users_role_enum') IS NOT NULL AS current_exists,
          to_regtype('public.user_role_enum_old') IS NOT NULL AS temporary_exists
      `);

      expect(enumStatus).toEqual([
        {
          original_exists: true,
          current_exists: false,
          temporary_exists: false,
        },
      ]);

      const enumValues: unknown = await queryRunner.query(`
        SELECT enumlabel
        FROM pg_enum
        WHERE enumtypid = to_regtype('public.user_role_enum')
        ORDER BY enumlabel
      `);

      expect(enumValues).toEqual([
        { enumlabel: 'admin' },
        { enumlabel: 'instructor' },
        { enumlabel: 'reception' },
        { enumlabel: 'student' },
      ]);

      const userEmail = `${randomUUID()}@test.com`;

      const userResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id, email, role, is_active, created_at, updated_at`,
        [userEmail, 'password_hash', 'admin'],
      );

      const users = userResult as {
        id: string;
        email: string;
        role: string;
        is_active: boolean;
        created_at: Date;
        updated_at: Date;
      }[];

      expect(users).toHaveLength(1);

      const user = users[0];

      expect(user.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );

      expect(user.email).toBe(userEmail);
      expect(user.role).toBe('admin');
      expect(user.is_active).toBe(true);
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);

      expect(await queryRunner.getTable('student_profiles')).toBeUndefined();
      expect(await queryRunner.getTable('staff_profiles')).toBeUndefined();

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });

    it('should restore the original schema and migration history after rollback', async () => {
      const originalUsersTable = await queryRunner.getTable('users');
      const originalStudentTable =
        await queryRunner.getTable('student_profiles');
      const originalStaffTable = await queryRunner.getTable('staff_profiles');

      expect(originalUsersTable).toBeDefined();
      expect(originalStudentTable).toBeDefined();
      expect(originalStaffTable).toBeDefined();

      const originalEnumValues: unknown = await queryRunner.query(`
        SELECT enumlabel
        FROM pg_enum
        WHERE enumtypid = to_regtype('public.users_role_enum')
        ORDER BY enumlabel
      `);

      expect(originalEnumValues).toEqual([
        { enumlabel: 'admin' },
        { enumlabel: 'instructor' },
        { enumlabel: 'reception' },
        { enumlabel: 'student' },
      ]);

      const originalMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(originalMigrationHistory).toEqual(initialMigrationHistory);

      const studentUserResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [`${randomUUID()}@test.com`, 'password_hash', 'student'],
      );

      const studentUsers = studentUserResult as InsertedUser[];

      const staffUserResult: unknown = await queryRunner.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [`${randomUUID()}@test.com`, 'password_hash', 'instructor'],
      );

      const staffUsers = staffUserResult as InsertedUser[];

      expect(studentUsers).toHaveLength(1);
      expect(staffUsers).toHaveLength(1);

      await queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [studentUsers[0].id, 'Student', 'Profile'],
      );

      await queryRunner.query(
        `INSERT INTO staff_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [staffUsers[0].id, 'Staff', 'Profile'],
      );

      await staffMigration.down(queryRunner);
      await studentMigration.down(queryRunner);
      await userMigration.down(queryRunner);

      for (const table of identityTables) {
        expect(await queryRunner.getTable(table)).toBeUndefined();
      }

      await queryRunner.rollbackTransaction();

      expect(queryRunner.isTransactionActive).toBe(false);

      expect(await queryRunner.getTable('users')).toEqual(originalUsersTable);

      expect(await queryRunner.getTable('student_profiles')).toEqual(
        originalStudentTable,
      );

      expect(await queryRunner.getTable('staff_profiles')).toEqual(
        originalStaffTable,
      );

      const restoredEnumValues: unknown = await queryRunner.query(`
        SELECT enumlabel
        FROM pg_enum
        WHERE enumtypid = to_regtype('public.users_role_enum')
        ORDER BY enumlabel
      `);

      expect(restoredEnumValues).toEqual(originalEnumValues);

      for (const table of identityTables) {
        const rows: unknown = await queryRunner.query(
          `SELECT id FROM ${table} LIMIT 1`,
        );

        expect(rows).toEqual([]);
      }

      const currentMigrationHistory: unknown = await queryRunner.query(
        `SELECT id, timestamp, name FROM migrations ORDER BY id`,
      );

      expect(currentMigrationHistory).toEqual(initialMigrationHistory);
    });
  });
});
