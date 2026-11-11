import { DataSource } from 'typeorm';

import { loadEnvironment } from './env.validation.js';
import { createTypeOrmOptions } from './typeorm.config.js';

const typeOrmOptions = createTypeOrmOptions(loadEnvironment());

export default new DataSource(typeOrmOptions);
