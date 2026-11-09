import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CredentialsService {
  constructor(private readonly passwordHasher: PasswordHasher) {}

  hashPassword(password: string): Promise<string> {
    return this.passwordHasher.hash(password);
  }

  checkPassword(
    password: string,
    storedHash: string | undefined,
  ): Promise<boolean> {
    return this.passwordHasher.verify(password, storedHash);
  }
}
