import 'dotenv/config';
import path from 'path';
import { DataSource } from 'typeorm';

import { TypeORMLogger } from './typeorm.logger';

const isProduction = process.env.NODE_ENV === 'production';

const SLOW_QUERY_MS = parseInt(process.env.SLOW_QUERY_MS ?? '300', 10);

export const appDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: !isProduction,
  logging: true,
  logger: new TypeORMLogger(SLOW_QUERY_MS),
  entities: [path.join(__dirname, '../../../modules/**/entities/*.{ts,js}')],
  subscribers: [],
  migrations: [],
});
