import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';

function shouldEnableSsl(databaseUrl?: string, sslFlag?: string): boolean {
  if (sslFlag === 'true') {
    return true;
  }
  if (sslFlag === 'false') {
    return false;
  }
  if (!databaseUrl) {
    return false;
  }
  return (
    databaseUrl.includes('supabase.co') ||
    databaseUrl.includes('supabase.com') ||
    databaseUrl.includes('sslmode=require')
  );
}

export function buildTypeOrmOptions(
  config: ConfigService,
): TypeOrmModuleOptions {
  const databaseUrl = config.get<string>('DATABASE_URL');
  const ssl = shouldEnableSsl(databaseUrl, config.get<string>('DATABASE_SSL'));

  const base: Partial<TypeOrmModuleOptions> = {
    type: 'postgres',
    synchronize: false,
    migrationsRun: false,
    autoLoadEntities: true,
    ssl: ssl ? { rejectUnauthorized: false } : false,
  };

  if (databaseUrl) {
    return {
      ...base,
      url: databaseUrl,
    };
  }

  return {
    ...base,
    host: config.get<string>('DB_HOST', 'localhost'),
    port: Number(config.get<string>('DB_PORT', '5432')),
    username: config.get<string>('DB_USERNAME', 'postgres'),
    password: config.get<string>('DB_PASSWORD', 'postgres'),
    database: config.get<string>('DB_DATABASE', 'mi_rutina'),
  };
}

export function buildCliDataSourceOptions(): DataSourceOptions {
  const databaseUrl = process.env.DATABASE_URL;
  const ssl = shouldEnableSsl(databaseUrl, process.env.DATABASE_SSL);

  const common = {
    type: 'postgres' as const,
    synchronize: false,
    entities: ['src/**/*.orm-{entity,entities}{.ts,.js}'],
    migrations: ['src/database/migrations/*{.ts,.js}'],
    ssl: ssl ? { rejectUnauthorized: false } : false,
  };

  if (databaseUrl) {
    return {
      ...common,
      url: databaseUrl,
    };
  }

  return {
    ...common,
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? '5432'),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_DATABASE ?? 'mi_rutina',
  };
}

export const AppDataSource = new DataSource(buildCliDataSourceOptions());
