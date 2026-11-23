import { Module } from '@nestjs/common';
import { SampleController } from './sample.controller.js';

@Module({
  controllers: [SampleController],
})
export class SampleModule {}
