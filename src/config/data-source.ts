import { DataSource } from 'typeorm';
import { config } from './env';
import { User } from '../entities/User';
import { Task } from '../entities/Task';
import path from 'path';

export const AppDataSource = new DataSource({
   type: 'mysql',
   host: config.db.host,
   port: config.db.port,
   username: config.db.username,
   password: config.db.password,
   database: config.db.database,
  
   // SSL for cloud databases
   ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined,
  
   entities: [User, Task],
  
   // CRITICAL: Never use synchronize in production!
   synchronize: false,
   migrations: [path.join(__dirname, '../migrations/*.{ts,js}')],
  
   // Logging - only errors in production
   logging: config.isDev ? ['error', 'warn', 'info'] : ['error'],
  
   // Connection pool
   extra: {
       connectionLimit: config.isProd ? 20 : 5,
   },
});
