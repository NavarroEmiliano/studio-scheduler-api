import 'reflect-metadata';

import dotenv from 'dotenv';
import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

import { assertExactTestDatabaseTarget } from './test-database-target.js';

export enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV!: Environment;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  @IsNotEmpty()
  DB_HOST!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT!: number;

  @IsString()
  @IsNotEmpty()
  DB_USER!: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  DB_NAME!: string;

  @IsString()
  @IsNotEmpty()
  DB_SCHEMA = 'public';

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_ISSUER!: string;

  @IsString()
  @IsNotEmpty()
  JWT_AUDIENCE!: string;
}

export function validate(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    validationError: { target: false, value: false },
  });

  if (errors.length > 0) {
    const fields = errors.map((error) => error.property).join(', ');
    throw new Error(`Invalid environment variables: ${fields}`);
  }

  assertTestEnvironmentIsSafe(validatedConfig);

  return validatedConfig;
}

export function getEnvFilePath(nodeEnv: unknown): string | undefined {
  if (nodeEnv === Environment.Production) {
    return undefined;
  }

  return nodeEnv === Environment.Test ? '.env.test' : '.env';
}

export function loadEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): EnvironmentVariables {
  const envFilePath = getEnvFilePath(source.NODE_ENV);
  const fileEnvironment: Record<string, string> = {};

  if (envFilePath) {
    dotenv.config({
      path: envFilePath,
      processEnv: fileEnvironment,
      quiet: true,
    });

    const fileErrors = validateSync(
      plainToInstance(EnvironmentVariables, fileEnvironment, {
        enableImplicitConversion: true,
      }),
      { skipMissingProperties: true },
    );
    if (fileErrors.length > 0) {
      const fields = fileErrors.map((e) => e.property).join(', ');
      throw new Error(`Invalid .env file (${envFilePath}): ${fields}`);
    }
  }

  const config =
    source.NODE_ENV === Environment.Test
      ? { ...source, ...fileEnvironment, NODE_ENV: Environment.Test }
      : { ...fileEnvironment, ...source };

  return validate(config);
}

function assertTestEnvironmentIsSafe(config: EnvironmentVariables): void {
  if (config.NODE_ENV === Environment.Test) {
    assertExactTestDatabaseTarget(config.NODE_ENV, {
      host: config.DB_HOST,
      port: config.DB_PORT,
      database: config.DB_NAME,
      schema: config.DB_SCHEMA,
    });
  }
}
