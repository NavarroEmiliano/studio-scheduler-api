import { QueryRunner } from 'typeorm';
import { createTestDataSource } from '../../../test/helpers/test-data-source.js';
import { StudentProfile } from './entities/student-profile.entity.js';
import { randomUUID } from 'node:crypto';
import { isUUID } from 'class-validator';

const dataSource = createTestDataSource();

async function createDbUser(queryRunner: QueryRunner): Promise<string> {
  const result: unknown = await queryRunner.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [`${randomUUID()}@test.com`, 'password_hash', 'student'],
  );

  const users = result as InsertedUser[];

  return users[0].id;
}

type InsertedUser = {
  id: string;
};

type InsertedStudentProfile = {
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
};

describe('Student SQL constraints', () => {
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

  it('should verify that the student_profiles table exists', async () => {
    const table = await queryRunner.getTable('student_profiles');
    expect(table).toBeDefined();
  });

  it('should contain exactly the seven expected columns', async () => {
    const table = await queryRunner.getTable('student_profiles');

    const expectedColumns = [
      'id',
      'user_id',
      'first_name',
      'last_name',
      'phone',
      'created_at',
      'updated_at',
    ];

    const columns = table?.columns.map((c) => c.name);

    expect(columns?.sort()).toEqual(expectedColumns.sort());
    expect(columns).toHaveLength(7);
  });

  it('should match the expected column types and lengths', async () => {
    const table = await queryRunner.getTable('student_profiles');

    const id = table?.columns.find((c) => c.name === 'id');
    expect(id?.type).toBe('uuid');

    const userId = table?.columns.find((c) => c.name === 'user_id');
    expect(userId?.type).toBe('uuid');

    const firstName = table?.columns.find((c) => c.name === 'first_name');
    expect(firstName?.type).toBe('character varying');
    expect(firstName?.length).toBe('100');

    const lastName = table?.columns.find((c) => c.name === 'last_name');
    expect(lastName?.type).toBe('character varying');
    expect(lastName?.length).toBe('100');

    const phone = table?.columns.find((c) => c.name === 'phone');
    expect(phone?.type).toBe('character varying');
    expect(phone?.length).toBe('30');

    const createdAt = table?.columns.find((c) => c.name === 'created_at');
    expect(createdAt?.type).toBe('timestamp with time zone');

    const updatedAt = table?.columns.find((c) => c.name === 'updated_at');
    expect(updatedAt?.type).toBe('timestamp with time zone');
  });

  it('should match the expected nullable columns and defaults', async () => {
    const table = await queryRunner.getTable('student_profiles');

    const id = table?.columns.find((c) => c.name === 'id');
    expect(id?.isNullable).toBe(false);
    expect(id?.isGenerated).toBe(true);
    expect(id?.generationStrategy).toBe('uuid');

    const userId = table?.columns.find((c) => c.name === 'user_id');
    expect(userId?.isNullable).toBe(false);
    expect(userId?.default).toBeUndefined();

    const firstName = table?.columns.find((c) => c.name === 'first_name');
    expect(firstName?.isNullable).toBe(false);
    expect(firstName?.default).toBeUndefined();

    const lastName = table?.columns.find((c) => c.name === 'last_name');
    expect(lastName?.isNullable).toBe(false);
    expect(lastName?.default).toBeUndefined();

    const phone = table?.columns.find((c) => c.name === 'phone');
    expect(phone?.isNullable).toBe(true);
    expect(phone?.default).toBeUndefined();

    const createdAt = table?.columns.find((c) => c.name === 'created_at');
    expect(createdAt?.isNullable).toBe(false);
    expect(createdAt?.default).toBe('now()');

    const updatedAt = table?.columns.find((c) => c.name === 'updated_at');
    expect(updatedAt?.isNullable).toBe(false);
    expect(updatedAt?.default).toBe('now()');
  });

  it('should enforce primary key, unique user_id and foreign key constraints', async () => {
    const table = await queryRunner.getTable('student_profiles');

    const primaryColumns = table?.primaryColumns.map((c) => c.name);
    expect(primaryColumns).toEqual(['id']);

    const uniques = table?.uniques.map((u) => u.columnNames);
    expect(uniques).toContainEqual(['user_id']);

    const foreignKey = table?.foreignKeys.find((fk) =>
      fk.columnNames.includes('user_id'),
    );

    expect(foreignKey?.columnNames).toEqual(['user_id']);
    expect(foreignKey?.referencedTableName).toBe('users');
    expect(foreignKey?.referencedColumnNames).toEqual(['id']);
    expect(foreignKey?.onDelete).toBe('RESTRICT');
    expect(foreignKey?.onUpdate).toBe('NO ACTION');
  });

  it('should map the profile and its user relation without duplicate columns', () => {
    const metadata = dataSource.getMetadata(StudentProfile);

    const expectedColumns = [
      { propertyName: 'id', databaseName: 'id' },
      { propertyName: 'userId', databaseName: 'user_id' },
      { propertyName: 'firstName', databaseName: 'first_name' },
      { propertyName: 'lastName', databaseName: 'last_name' },
      { propertyName: 'phone', databaseName: 'phone' },
      { propertyName: 'createdAt', databaseName: 'created_at' },
      { propertyName: 'updatedAt', databaseName: 'updated_at' },
    ];

    const columns = metadata.columns.map((c) => ({
      propertyName: c.propertyName,
      databaseName: c.databaseName,
    }));

    expect(metadata.tableName).toBe('student_profiles');
    expect(columns).toHaveLength(7);
    expect(columns).toEqual(expect.arrayContaining(expectedColumns));

    expect(metadata.primaryColumns.map((c) => c.databaseName)).toEqual(['id']);

    const id = metadata.columns.find((c) => c.propertyName === 'id');
    expect(id?.type).toBe('uuid');
    expect(id?.isNullable).toBe(false);
    expect(id?.isPrimary).toBe(true);
    expect(id?.isGenerated).toBe(true);
    expect(id?.generationStrategy).toBe('uuid');

    const userId = metadata.columns.find((c) => c.propertyName === 'userId');
    expect(userId?.type).toBe('uuid');
    expect(userId?.isNullable).toBe(false);
    expect(userId?.default).toBeUndefined();

    const firstName = metadata.columns.find(
      (c) => c.propertyName === 'firstName',
    );
    expect(firstName?.type).toBe('varchar');
    expect(firstName?.length).toBe('100');
    expect(firstName?.isNullable).toBe(false);
    expect(firstName?.default).toBeUndefined();

    const lastName = metadata.columns.find(
      (c) => c.propertyName === 'lastName',
    );
    expect(lastName?.type).toBe('varchar');
    expect(lastName?.length).toBe('100');
    expect(lastName?.isNullable).toBe(false);
    expect(lastName?.default).toBeUndefined();

    const phone = metadata.columns.find((c) => c.propertyName === 'phone');
    expect(phone?.type).toBe('varchar');
    expect(phone?.length).toBe('30');
    expect(phone?.isNullable).toBe(true);
    expect(phone?.default).toBeUndefined();

    const createdAt = metadata.columns.find(
      (c) => c.propertyName === 'createdAt',
    );
    expect(createdAt?.type).toBe('timestamptz');
    expect(createdAt?.isNullable).toBe(false);
    expect(createdAt?.isCreateDate).toBe(true);
    expect(createdAt?.default).toEqual(expect.any(Function));

    if (typeof createdAt?.default === 'function') {
      expect(createdAt.default()).toBe('now()');
    }

    const updatedAt = metadata.columns.find(
      (c) => c.propertyName === 'updatedAt',
    );
    expect(updatedAt?.type).toBe('timestamptz');
    expect(updatedAt?.isNullable).toBe(false);
    expect(updatedAt?.isUpdateDate).toBe(true);
    expect(updatedAt?.default).toEqual(expect.any(Function));

    if (typeof updatedAt?.default === 'function') {
      expect(updatedAt.default()).toBe('now()');
    }

    const relation = metadata.relations.find((r) => r.propertyName === 'user');

    expect(metadata.relations).toHaveLength(1);
    expect(relation?.isOneToOne).toBe(true);
    expect(relation?.isOwning).toBe(true);
    expect(relation?.isNullable).toBe(false);
    expect(relation?.inverseEntityMetadata.tableName).toBe('users');
    expect(relation?.onDelete).toBe('RESTRICT');

    expect(relation?.joinColumns.map((c) => c.databaseName)).toEqual([
      'user_id',
    ]);

    expect(
      relation?.joinColumns.map((c) => c.referencedColumn?.databaseName),
    ).toEqual(['id']);

    expect(relation?.isCascadeInsert).toBe(false);
    expect(relation?.isCascadeUpdate).toBe(false);
    expect(relation?.isCascadeRemove).toBe(false);
    expect(relation?.isCascadeSoftRemove).toBe(false);
    expect(relation?.isCascadeRecover).toBe(false);
  });

  it('should insert a valid student profile with null phone', async () => {
    const insertedUserId = await createDbUser(queryRunner);
    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles (user_id, first_name, last_name)
      values($1, $2, $3)
      RETURNING *`,
      [insertedUserId, 'firstName', 'lastName'],
    );

    const students = result as InsertedStudentProfile[];

    expect(students).toHaveLength(1);

    expect(students[0]).toMatchObject({
      user_id: insertedUserId,
      first_name: 'firstName',
      last_name: 'lastName',
      phone: null,
    });
  });

  it('should preserve a provided phone number', async () => {
    const insertedUserId = await createDbUser(queryRunner);
    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles (user_id, first_name, last_name, phone)
      values($1, $2, $3, $4)
      RETURNING *`,
      [insertedUserId, 'firstName', 'lastName', '+1234567890'],
    );

    const students = result as InsertedStudentProfile[];

    expect(students).toHaveLength(1);

    expect(students[0]).toMatchObject({
      user_id: insertedUserId,
      first_name: 'firstName',
      last_name: 'lastName',
      phone: '+1234567890',
    });
  });

  it('should generate a UUID v4 and valid timestamps', async () => {
    const insertedUserId = await createDbUser(queryRunner);

    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles (user_id, first_name, last_name)
     VALUES ($1, $2, $3)
     RETURNING id, created_at, updated_at`,
      [insertedUserId, 'firstName', 'lastName'],
    );

    const students = result as {
      id: string;
      created_at: Date;
      updated_at: Date;
    }[];

    expect(students).toHaveLength(1);

    const student = students[0];

    expect(isUUID(student.id, '4')).toBe(true);
    expect(student.created_at).toBeInstanceOf(Date);
    expect(student.updated_at).toBeInstanceOf(Date);

    expect(student.created_at.getTime()).toBe(student.updated_at.getTime());
  });

  it('should accept the maximum valid field lengths', async () => {
    const insertedUserId = await createDbUser(queryRunner);

    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles (user_id, first_name, last_name, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING first_name, last_name, phone`,
      [insertedUserId, 'a'.repeat(100), 'b'.repeat(100), '1'.repeat(30)],
    );

    const students = result as {
      first_name: string;
      last_name: string;
      phone: string;
    }[];

    expect(students).toHaveLength(1);
    expect(students[0].first_name).toHaveLength(100);
    expect(students[0].last_name).toHaveLength(100);
    expect(students[0].phone).toHaveLength(30);
  });

  it('should update updatedAt without changing the original identity', async () => {
    const insertedUserId = await createDbUser(queryRunner);
    const oldDate = new Date('2020-01-01T00:00:00.000Z');

    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles
       (user_id, first_name, last_name, phone, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $5)
     RETURNING id`,
      [insertedUserId, 'firstName', 'lastName', '123456789', oldDate],
    );

    const students = result as { id: string }[];

    const student = await queryRunner.manager.findOneByOrFail(StudentProfile, {
      id: students[0].id,
    });

    const original = {
      id: student.id,
      userId: student.userId,
      lastName: student.lastName,
      phone: student.phone,
      createdAt: student.createdAt.getTime(),
      updatedAt: student.updatedAt.getTime(),
    };

    student.firstName = 'updated first name';

    await queryRunner.manager.save(student);

    const updatedStudent = await queryRunner.manager.findOneByOrFail(
      StudentProfile,
      { id: original.id },
    );

    expect(updatedStudent).toMatchObject({
      id: original.id,
      userId: original.userId,
      firstName: 'updated first name',
      lastName: original.lastName,
      phone: original.phone,
    });

    expect(updatedStudent.createdAt.getTime()).toBe(original.createdAt);

    expect(updatedStudent.updatedAt.getTime()).toBeGreaterThan(
      original.updatedAt,
    );
  });

  it('should reject a nonexistent user_id', async () => {
    const nonexistentUserId = randomUUID();

    const users: unknown = await queryRunner.query(
      'SELECT id FROM users WHERE id = $1',
      [nonexistentUserId],
    );

    expect(users).toEqual([]);

    await expect(
      queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
       VALUES ($1, $2, $3)`,
        [nonexistentUserId, 'firstName', 'lastName'],
      ),
    ).rejects.toMatchObject({
      driverError: {
        code: '23503',
      },
    });
  });

  it.each(['first_name', 'last_name'])(
    'should reject NULL in %s',
    async (column) => {
      const insertedUserId = await createDbUser(queryRunner);

      await expect(
        queryRunner.query(
          `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
          [
            insertedUserId,
            column === 'first_name' ? null : 'first_name',
            column === 'last_name' ? null : 'last_name',
          ],
        ),
      ).rejects.toMatchObject({
        driverError: {
          code: '23502',
        },
      });
    },
  );

  it.each(['first_name', 'last_name', 'phone'])(
    'should reject values exceeding the length of %s',
    async (column) => {
      const insertedUserId = await createDbUser(queryRunner);

      await expect(
        queryRunner.query(
          `INSERT INTO student_profiles (user_id, first_name, last_name, phone)
      VALUES ($1, $2, $3, $4)`,
          [
            insertedUserId,
            column === 'first_name' ? 'a'.repeat(101) : 'a',
            column === 'last_name' ? 'b'.repeat(101) : 'b',
            column === 'phone' ? '1'.repeat(31) : '1',
          ],
        ),
      ).rejects.toMatchObject({
        driverError: {
          code: '22001',
        },
      });
    },
  );

  it('should reject a duplicate user_id', async () => {
    const insertedUserId = await createDbUser(queryRunner);

    await queryRunner.query(
      `INSERT INTO student_profiles (user_id, first_name, last_name)
       VALUES ($1, $2, $3)`,
      [insertedUserId, 'firstName', 'lastName'],
    );

    await expect(
      queryRunner.query(
        `INSERT INTO student_profiles (user_id, first_name, last_name)
         VALUES ($1, $2, $3)`,
        [insertedUserId, 'another first name', 'another last name'],
      ),
    ).rejects.toMatchObject({
      driverError: {
        code: '23505',
      },
    });
  });

  it('should reject deleting a referenced user and preserve both rows', async () => {
    const SAVEPOINT_NAME = 'sp_1';
    const insertedUserId = await createDbUser(queryRunner);

    const result: unknown = await queryRunner.query(
      `INSERT INTO student_profiles
       (user_id, first_name, last_name, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
      [insertedUserId, 'firstName', 'lastName', '123456789'],
    );

    const students = result as { id: string }[];

    const createdStudentId = students[0].id;

    expect(students).toHaveLength(1);

    await queryRunner.query(
      `
      SAVEPOINT ${SAVEPOINT_NAME}`,
    );

    await expect(
      queryRunner.query(
        `
        DELETE FROM users WHERE id = $1`,
        [insertedUserId],
      ),
    ).rejects.toMatchObject({
      driverError: {
        code: '23001',
      },
    });

    await queryRunner.query(
      `
      ROLLBACK TO SAVEPOINT ${SAVEPOINT_NAME}`,
    );

    const userResult: unknown = await queryRunner.query(
      `SELECT id FROM users WHERE id = $1`,
      [insertedUserId],
    );

    const users = userResult as InsertedUser[];

    expect(users).toHaveLength(1);
    expect(users[0].id).toBe(insertedUserId);

    const studentResult: unknown = await queryRunner.query(
      `SELECT id, user_id FROM student_profiles WHERE id = $1`,
      [createdStudentId],
    );

    const afterRollbackStudents = studentResult as {
      id: string;
      user_id: string;
    }[];

    expect(afterRollbackStudents).toHaveLength(1);
    expect(afterRollbackStudents[0].id).toBe(createdStudentId);
    expect(afterRollbackStudents[0].user_id).toBe(insertedUserId);
  });
});
