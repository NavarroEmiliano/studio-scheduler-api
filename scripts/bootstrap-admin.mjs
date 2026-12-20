import { NestFactory } from '@nestjs/core';

async function main() {
  const environment = process.env.NODE_ENV;

  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('Invalid environment');
  }

  const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('missing admin credentials');
  }

  const { loadEnvironment } = await import('../dist/config/env.validation.js');

  const config = loadEnvironment();

  const target = `${config.DB_HOST}:${config.DB_PORT}/${config.DB_NAME}/${config.DB_SCHEMA}`;

  if (process.argv[2] !== target) {
    throw new Error('database target mismatch');
  }

  const { AppModule } = await import('../dist/app.module.js');

  const { BootstrapAdminService } =
    await import('../dist/identity/users/bootstrap-admin.service.js');

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });

  try {
    const service = app.get(BootstrapAdminService);

    const created = await service.bootstrap({ email, password });

    console.log(
      created ? 'admin created successfully' : 'admin already exists',
    );
  } finally {
    await app.close();
  }
}

try {
  await main();
} catch {
  console.error('admin bootstrap failed');
  process.exitCode = 1;
}
