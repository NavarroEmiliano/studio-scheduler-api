import { BadRequestException, type ArgumentMetadata } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createValidationPipe } from '../config/validation.config.js';
import { UserRole } from './users/enums/user-role.enum.js';
import { CreateUserDto } from './users/dto/create-user.dto.js';
import { CreateStudentProfileDto } from './students/dto/create-student-profile.dto.js';
import { CreateStaffProfileDto } from './staff/dto/create-staff-profile.dto.js';
import { CreateStudentRequestDto } from './students/dto/create-student-request.dto.js';
import { CreateStaffRequestDto } from './staff/dto/create-staff-request.dto.js';
import { LoginDto } from '../auth/dto/login.dto.js';
import { ListStudentsQueryDto } from './students/dto/list-students-query.dto.js';
import { UpdateStudentProfileDto } from './students/dto/update-student-profile.dto.js';

const validationPipe = createValidationPipe();

function validateAndTransform(
  payload: unknown,
  metadata: ArgumentMetadata<unknown>,
): Promise<unknown> {
  return validationPipe.transform(payload, metadata);
}

async function expectValidationError(
  validationPromise: Promise<unknown>,
  expectedField: string,
): Promise<void> {
  await expect(validationPromise).rejects.toBeInstanceOf(BadRequestException);

  await expect(validationPromise).rejects.toMatchObject({
    response: {
      message: expect.arrayContaining([
        expect.stringContaining(expectedField),
      ]) as unknown,
    },
  });
}

const maxLengthEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}`;

describe('Identity DTO validation', () => {
  describe('ValidationPipe setup', () => {
    it('should transform a valid payload into a CreateUserDto instance', async () => {
      const payload = {
        email: 'test@test.com',
        password: 'password1234',
        role: UserRole.STUDENT,
      };

      const validatedDto = await validateAndTransform(payload, {
        type: 'body',
        metatype: CreateUserDto,
      });

      expect(validatedDto).toBeInstanceOf(CreateUserDto);
      expect(validatedDto).toEqual(payload);
    });
  });

  describe('CreateUserDto', () => {
    it.each([
      [UserRole.ADMIN, 'a'.repeat(12), 'admin@test.com'],
      [UserRole.RECEPTION, 'a'.repeat(72), 'reception@test.com'],
      [UserRole.INSTRUCTOR, ' password1234 ', maxLengthEmail],
    ])(
      'should accept valid user credentials and role: %s',
      async (role, password, email) => {
        const payload = {
          role,
          password,
          email,
        };

        const validatedDto = await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateUserDto,
        });

        expect(validatedDto).toBeInstanceOf(CreateUserDto);
        expect(validatedDto).toEqual(payload);
      },
    );

    it.each([
      ['invalid role', 'role', 'invalid-role'],
      ['short password', 'password', 'a'.repeat(11)],
      ['long password', 'password', 'a'.repeat(73)],
      ['non-string password', 'password', 123456],
      ['invalid email', 'email', 'admin-email'],
      ['long email', 'email', longEmail],
      ['missing email', 'email', undefined],
      ['missing password', 'password', undefined],
      ['missing role', 'role', undefined],
    ] as const)(
      'should reject invalid user creation: %s',
      async (_testCase, property, value) => {
        const payload: Record<string, unknown> = {
          role: UserRole.ADMIN,
          password: 'password1234',
          email: 'admin@test.com',
          [property]: value,
        };

        if (value === undefined) {
          delete payload[property];
        }

        const validationPromise = validateAndTransform(payload, {
          type: 'body',
          metatype: CreateUserDto,
        });

        await expectValidationError(validationPromise, property);
      },
    );

    it.each([
      ['id', randomUUID()],
      ['passwordHash', 'fake-hash'],
      ['isActive', false],
    ] as const)(
      'should reject protected user property: %s',
      async (property, value) => {
        const payload = {
          role: UserRole.ADMIN,
          password: 'password1234',
          email: 'admin@test.com',
          [property]: value,
        };

        const validationPromise = validateAndTransform(payload, {
          type: 'body',
          metatype: CreateUserDto,
        });

        await expectValidationError(validationPromise, property);
      },
    );
  });

  describe('Profile DTOs', () => {
    describe('CreateStudentProfileDto', () => {
      it('should accept student profile name boundaries', async () => {
        const payload = {
          firstName: 'a',
          lastName: 'á'.repeat(100),
        };

        const validatedDto = (await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateStudentProfileDto,
        })) as CreateStudentProfileDto;

        expect(validatedDto).toBeInstanceOf(CreateStudentProfileDto);
        expect(validatedDto).toEqual(payload);
        expect(validatedDto.phone).toBeUndefined();
      });

      it.each([
        ['missing firstName', 'firstName', undefined],
        ['non-string firstName', 'firstName', 123],
        ['long firstName', 'firstName', 'a'.repeat(101)],
        ['missing lastName', 'lastName', undefined],
        ['non-string lastName', 'lastName', 123],
        ['long lastName', 'lastName', 'a'.repeat(101)],
        ['empty firstName', 'firstName', ''],
        ['null lastName', 'lastName', null],
        ['whitespace firstName', 'firstName', '   '],
      ] as const)(
        'should reject invalid student profile names: %s',
        async (_testCase, property, value) => {
          const payload: Record<string, unknown> = {
            firstName: 'Ana',
            lastName: 'Pérez',
            [property]: value,
          };

          if (value === undefined) {
            delete payload[property];
          }

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStudentProfileDto,
          });

          await expectValidationError(validationPromise, property);
        },
      );

      it.each([
        ['null phone', null],
        ['maximum length phone', '1'.repeat(30)],
      ])(
        'should accept optional or valid student phone: %s',
        async (_testCase, phone) => {
          const payload = {
            firstName: 'Ana',
            lastName: 'Pérez',
            phone,
          };

          const validatedDto = (await validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStudentProfileDto,
          })) as CreateStudentProfileDto;

          expect(validatedDto).toBeInstanceOf(CreateStudentProfileDto);
          expect(validatedDto).toEqual(payload);
        },
      );

      it.each([
        ['empty phone', ''],
        ['long phone', '1'.repeat(31)],
        ['non-string phone', 123456],
      ])(
        'should reject invalid student phone: %s',
        async (_testCase, phone) => {
          const payload = {
            firstName: 'Ana',
            lastName: 'Pérez',
            phone,
          };

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStudentProfileDto,
          });

          await expectValidationError(validationPromise, 'phone');
        },
      );
    });

    describe('CreateStaffProfileDto', () => {
      it('should accept valid staff name and phone boundaries', async () => {
        const payload = {
          firstName: 'a',
          lastName: 'á'.repeat(100),
          phone: '1'.repeat(30),
          role: UserRole.INSTRUCTOR,
        };

        const validatedDto = await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateStaffProfileDto,
        });

        expect(validatedDto).toBeInstanceOf(CreateStaffProfileDto);
        expect(validatedDto).toEqual(payload);
      });

      it.each([
        ['non-string firstName', 'firstName', 123],
        ['missing lastName', 'lastName', undefined],
        ['long lastName', 'lastName', 'a'.repeat(101)],
        ['whitespace firstName', 'firstName', '   '],
        ['long phone', 'phone', '1'.repeat(31)],
        ['non-string phone', 'phone', 123456],
      ] as const)(
        'should reject invalid staff name or phone: %s',
        async (_testCase, property, value) => {
          const payload: Record<string, unknown> = {
            firstName: 'Ana',
            lastName: 'Pérez',
            phone: '123456',
            role: UserRole.INSTRUCTOR,
            [property]: value,
          };

          if (value === undefined) {
            delete payload[property];
          }

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStaffProfileDto,
          });

          await expectValidationError(validationPromise, property);
        },
      );

      it.each([
        [UserRole.RECEPTION, undefined],
        [UserRole.INSTRUCTOR, null],
      ])('should accept staff role %s', async (role, phone) => {
        const payload = {
          firstName: 'Ana',
          lastName: 'Pérez',
          role,
          phone,
        };

        if (phone === undefined) {
          delete payload.phone;
        }

        const validatedDto = (await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateStaffProfileDto,
        })) as CreateStaffProfileDto;

        expect(validatedDto).toBeInstanceOf(CreateStaffProfileDto);
        expect(validatedDto.role).toBe(role);
        expect(validatedDto.phone).toBe(phone);
        expect(validatedDto).toEqual(payload);
      });

      it.each([UserRole.ADMIN, UserRole.STUDENT, 'invalid-role', undefined])(
        'should reject invalid staff role case: %s',
        async (role) => {
          const payload = {
            firstName: 'Ana',
            lastName: 'Pérez',
            phone: '123456',
            role,
          };

          if (role === undefined) {
            delete payload.role;
          }

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStaffProfileDto,
          });

          await expectValidationError(validationPromise, 'role');
        },
      );
    });
  });

  describe('Request DTOs and LoginDto', () => {
    describe('CreateStudentRequestDto', () => {
      it('should accept a valid student creation request', async () => {
        const payload = {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'student@test.com',
          password: 'password1234',
        };

        const validatedDto = (await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateStudentRequestDto,
        })) as CreateStudentRequestDto;

        expect(validatedDto).toBeInstanceOf(CreateStudentRequestDto);
        expect(validatedDto).toEqual(payload);
        expect(validatedDto.phone).toBeUndefined();
      });

      it.each([
        ['empty firstName', 'firstName', ''],
        ['invalid email', 'email', 'student-email'],
        ['long email', 'email', longEmail],
        ['short password', 'password', 'a'.repeat(11)],
        ['long password', 'password', 'a'.repeat(73)],
        ['extra role', 'role', UserRole.ADMIN],
        ['extra passwordHash', 'passwordHash', 'fake-hash'],
      ] as const)(
        'should reject invalid student request: %s',
        async (_testCase, property, value) => {
          const payload = {
            firstName: 'Ana',
            lastName: 'Pérez',
            email: 'student@test.com',
            password: 'password1234',
            [property]: value,
          };

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStudentRequestDto,
          });

          await expectValidationError(validationPromise, property);
        },
      );
    });

    describe('CreateStaffRequestDto', () => {
      it('should accept a valid staff creation request', async () => {
        const payload = {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'staff@test.com',
          password: 'a'.repeat(72),
          role: UserRole.RECEPTION,
        };

        const validatedDto = await validateAndTransform(payload, {
          type: 'body',
          metatype: CreateStaffRequestDto,
        });

        expect(validatedDto).toBeInstanceOf(CreateStaffRequestDto);
        expect(validatedDto).toEqual(payload);
      });

      it.each([
        ['empty firstName', 'firstName', ''],
        ['forbidden role', 'role', UserRole.ADMIN],
        ['invalid email', 'email', 'staff-email'],
        ['long email', 'email', longEmail],
        ['short password', 'password', 'a'.repeat(11)],
        ['long password', 'password', 'a'.repeat(73)],
        ['extra isActive', 'isActive', false],
      ] as const)(
        'should reject invalid staff request: %s',
        async (_testCase, property, value) => {
          const payload = {
            firstName: 'Ana',
            lastName: 'Pérez',
            email: 'staff@test.com',
            password: 'a'.repeat(72),
            role: UserRole.RECEPTION,
            [property]: value,
          };

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: CreateStaffRequestDto,
          });

          await expectValidationError(validationPromise, property);
        },
      );
    });

    describe('LoginDto', () => {
      it.each([
        ['password with spaces', ' password1234 '],
        ['empty password', ''],
      ])(
        'should preserve login password case: %s',
        async (_testCase, password) => {
          const payload = {
            email: 'test@test.com',
            password,
          };

          const validatedDto = await validateAndTransform(payload, {
            type: 'body',
            metatype: LoginDto,
          });

          expect(validatedDto).toBeInstanceOf(LoginDto);
          expect(validatedDto).toEqual(payload);
        },
      );

      it.each([
        ['invalid email', 'email', 'invalid-email'],
        ['long email', 'email', longEmail],
        ['non-string password', 'password', 123456],
        ['missing password', 'password', undefined],
        ['extra role', 'role', UserRole.ADMIN],
      ] as const)(
        'should reject invalid login payload: %s',
        async (_testCase, property, value) => {
          const payload: Record<string, unknown> = {
            email: 'test@test.com',
            password: 'password1234',
            [property]: value,
          };

          if (value === undefined) {
            delete payload[property];
          }

          const validationPromise = validateAndTransform(payload, {
            type: 'body',
            metatype: LoginDto,
          });

          await expectValidationError(validationPromise, property);
        },
      );
    });
  });

  describe('ListStudentsQueryDto', () => {
    it.each([
      ['defaults', {}, { page: 1, limit: 20 }],
      [
        'explicit pagination',
        { page: '2', limit: '100' },
        { page: 2, limit: 100 },
      ],
      ['minimum pagination', { page: '1', limit: '1' }, { page: 1, limit: 1 }],
    ])(
      'should transform pagination query case: %s',
      async (_testCase, input, expected) => {
        const validatedDto = (await validateAndTransform(input, {
          type: 'query',
          metatype: ListStudentsQueryDto,
        })) as ListStudentsQueryDto;

        expect(validatedDto).toBeInstanceOf(ListStudentsQueryDto);
        expect(validatedDto).toMatchObject(expected);
        expect(validatedDto.search).toBeUndefined();
      },
    );

    it.each([
      ['zero page', { page: '0' }, 'page'],
      ['fractional page', { page: '1.5' }, 'page'],
      ['non-numeric page', { page: 'abc' }, 'page'],
      ['repeated page', { page: ['1', '2'] }, 'page'],
      ['zero limit', { limit: '0' }, 'limit'],
      ['excessive limit', { limit: '101' }, 'limit'],
      ['empty limit', { limit: '' }, 'limit'],
      ['unsafe page', { page: String(Number.MAX_SAFE_INTEGER + 1) }, 'page'],
      [
        'unsafe offset',
        { page: String(Number.MAX_SAFE_INTEGER), limit: '100' },
        'page',
      ],
      ['extra query', { sort: 'name' }, 'sort'],
    ])(
      'should reject invalid pagination case: %s',
      async (_testCase, input, expectedField) => {
        const payload = {
          page: '1',
          limit: '20',
          ...input,
        };

        const validationPromise = validateAndTransform(payload, {
          type: 'query',
          metatype: ListStudentsQueryDto,
        });

        await expectValidationError(validationPromise, expectedField);
      },
    );

    it.each([
      ['omitted search', {}, undefined],
      ['trimmed search', { search: '   Ana   ' }, 'Ana'],
      ['whitespace search', { search: '   ' }, ''],
      ['maximum length', { search: 'a'.repeat(100) }, 'a'.repeat(100)],
    ])(
      'should normalize valid search: %s',
      async (_testCase, input, expected) => {
        const validatedDto = (await validateAndTransform(input, {
          type: 'query',
          metatype: ListStudentsQueryDto,
        })) as ListStudentsQueryDto;

        expect(validatedDto).toBeInstanceOf(ListStudentsQueryDto);
        expect(validatedDto.search).toBe(expected);
        expect(validatedDto.page).toBe(1);
        expect(validatedDto.limit).toBe(20);
      },
    );

    it.each([
      ['long search', 'a'.repeat(101)],
      ['non-string search', ['Ana', 'Pérez']],
    ])('should reject invalid search: %s', async (_testCase, search) => {
      const payload = {
        search,
      };

      const validationPromise = validateAndTransform(payload, {
        type: 'query',
        metatype: ListStudentsQueryDto,
      });

      await expectValidationError(validationPromise, 'search');
    });
  });

  describe('UpdateStudentProfileDto', () => {
    it('should allow omitted names and trim provided names', async () => {
      const payload = {
        firstName: ' Ana ',
      };

      const validatedDto = (await validateAndTransform(payload, {
        type: 'body',
        metatype: UpdateStudentProfileDto,
      })) as UpdateStudentProfileDto;

      expect(validatedDto).toBeInstanceOf(UpdateStudentProfileDto);
      expect(validatedDto.firstName).toBe('Ana');
      expect(validatedDto.lastName).toBeUndefined();
      expect(validatedDto.phone).toBeUndefined();
    });

    it.each([
      ['null firstName', 'firstName', null],
      ['null lastName', 'lastName', null],
      ['whitespace firstName', 'firstName', '   '],
      ['long lastName', 'lastName', ` ${'a'.repeat(101)} `],
      ['non-string firstName', 'firstName', 123],
    ] as const)(
      'should reject invalid update name case: %s',
      async (_testCase, property, value) => {
        const payload = {
          [property]: value,
        };

        const validationPromise = validateAndTransform(payload, {
          type: 'body',
          metatype: UpdateStudentProfileDto,
        });

        await expectValidationError(validationPromise, property);
      },
    );

    it.each([
      ['omitted phone', { firstName: 'Ana' }, undefined],
      ['clear phone', { phone: null }, null],
      ['trimmed phone', { phone: ' 123 ' }, '123'],
    ])(
      'should accept optional update phone: %s',
      async (_testCase, input, expected) => {
        const validatedDto = (await validateAndTransform(input, {
          type: 'body',
          metatype: UpdateStudentProfileDto,
        })) as UpdateStudentProfileDto;

        expect(validatedDto).toBeInstanceOf(UpdateStudentProfileDto);
        expect(validatedDto.phone).toBe(expected);
      },
    );

    it.each([
      ['long phone', '1'.repeat(31)],
      ['whitespace phone', '   '],
      ['non-string phone', 123],
    ])('should reject invalid update phone: %s', async (_testCase, phone) => {
      const payload = {
        phone,
      };

      const validationPromise = validateAndTransform(payload, {
        type: 'body',
        metatype: UpdateStudentProfileDto,
      });

      await expectValidationError(validationPromise, 'phone');
    });

    it.each([
      ['role', UserRole.ADMIN],
      ['email', 'other@test.com'],
      ['passwordHash', 'fake-hash'],
      ['isActive', false],
      ['userId', randomUUID()],
    ] as const)(
      'should reject protected fields in student updates: %s',
      async (property, value) => {
        const payload = {
          firstName: 'Ana',
          [property]: value,
        };

        const validationPromise = validateAndTransform(payload, {
          type: 'body',
          metatype: UpdateStudentProfileDto,
        });

        await expectValidationError(validationPromise, property);
      },
    );

    it('should allow an empty object at DTO level', async () => {
      const payload = {};

      const validatedDto = (await validateAndTransform(payload, {
        type: 'body',
        metatype: UpdateStudentProfileDto,
      })) as UpdateStudentProfileDto;

      expect(validatedDto).toBeInstanceOf(UpdateStudentProfileDto);
      expect(validatedDto.firstName).toBeUndefined();
      expect(validatedDto.lastName).toBeUndefined();
      expect(validatedDto.phone).toBeUndefined();
    });
  });
});
