import { Injectable } from '@nestjs/common';
import * as argon2id from 'argon2';

@Injectable()
export class PasswordHasher {
  async hash(plain: string): Promise<string> {
    return argon2id.hash(plain);
  }

  async verify(hash: string, plain: string): Promise<boolean> {
    return argon2id.verify(hash, plain);
  }
}
