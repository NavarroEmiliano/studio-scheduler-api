import { SnakeNamingStrategy } from 'typeorm-naming-strategy';

export const typeormSharedOptions = {
  namingStrategy: new SnakeNamingStrategy(),
  synchronize: false,
  migrationsRun: false,
};
