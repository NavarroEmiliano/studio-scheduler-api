import { Body, Controller, Post } from '@nestjs/common';
import { SampleDto } from './sample.dto.js';

@Controller()
export class SampleController {
  @Post('test/sample')
  createSample(@Body() body: SampleDto): SampleDto {
    return body;
  }

  @Post('test/transform')
  checkTransformation(@Body() body: SampleDto) {
    return {
      isDtoInstance: body instanceof SampleDto,
    };
  }
}
