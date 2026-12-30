import { INestApplication, ValidationPipe } from '@nestjs/common';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
}

export function configureValidation(app: INestApplication) {
  app.useGlobalPipes(createValidationPipe());
}
