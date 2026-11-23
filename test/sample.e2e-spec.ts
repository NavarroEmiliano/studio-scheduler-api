import type { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { configureValidation } from '../src/config/validation.config.js';
import { SampleModule } from './fixtures/sample.module.js';

describe('Sample validation (e2e)', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [SampleModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureValidation(app);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should accept a valid payload', async () => {
    await request(app.getHttpServer())
      .post('/test/sample')
      .send({
        name: 'Emiliano',
        age: 33,
      })
      .expect(201);
  });

  it('should reject unknown properties', async () => {
    await request(app.getHttpServer())
      .post('/test/sample')
      .send({
        name: 'Emiliano',
        age: 33,
        role: 'admin',
      })
      .expect(400);
  });

  it('should reject an invalid data type', async () => {
    await request(app.getHttpServer())
      .post('/test/sample')
      .send({
        name: 'Emiliano',
        age: 'texto',
      })
      .expect(400);
  });

  it('should reject a missing required property', async () => {
    await request(app.getHttpServer())
      .post('/test/sample')
      .send({
        age: 33,
      })
      .expect(400);
  });

  it('should reject an age below the minimum', async () => {
    await request(app.getHttpServer())
      .post('/test/sample')
      .send({
        name: 'Emiliano',
        age: 17,
      })
      .expect(400);
  });

  it('should transform the payload into a DTO instance', async () => {
    await request(app.getHttpServer())
      .post('/test/transform')
      .send({
        name: 'Emiliano',
        age: 33,
      })
      .expect(201)
      .expect({
        isDtoInstance: true,
      });
  });
});
