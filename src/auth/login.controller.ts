import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ValidateCredentialsService } from './validate-credentials.service.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AccessTokenService,
} from './access-token.service.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class LoginController {
  constructor(
    private readonly validateCredentialsService: ValidateCredentialsService,
    private readonly accessTokenService: AccessTokenService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto) {
    const { email, password } = loginDto;
    const user = await this.validateCredentialsService.validate(
      email,
      password,
    );

    const accessToken = await this.accessTokenService.sign(user);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };
  }
}
