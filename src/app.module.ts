import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { FileTemplateEngine, MailModule, ResendTransport } from '@nestjs/mail';
import { createObserveModule } from '@nestjs/observe';
import { OutboxModule, OutboxStorage } from '@nestjs/outbox';
import { fromDrizzle, PostgresOutboxStore } from '@nestjs/outbox/postgres';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
// import { drizzle } from 'drizzle-orm/neon-serverless';
import { PassportModule } from '@nestjs/passport';
import { drizzle } from 'drizzle-orm/node-postgres';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import {
  AppConfig,
  appConfigSchema,
  AppConfigType,
} from './common/config/app.config.js';
import {
  DatabaseType,
  relations,
} from './common/databases/drizzle.database.js';
import { waitForDatabase } from './common/databases/drizzle.lib.js';
import { JwtStrategy } from './common/strategies/jwt.strategy.js';
import { AuthModule } from './modules/auth/auth.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [AppConfig],
      validationSchema: appConfigSchema,
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'nestjs-app',
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 10,
        },
      ],
    }),
    DrizzleModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfigType>) => ({
        drizzle,
        connection: configService?.getOrThrow('DATABASE_NEON_URL'),
        relations,
      }),
    }),
    OutboxModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfigType>) => ({
        relay: {
          enabled: configService?.getOrThrow('OUTBOX_RELAY') !== 'off',
          // pollInterval: '1s',
          // lease: '30s',
          // publishTimeout: '10s',
        },
        retry: {
          attempts: 10,
          backoff: {
            delay: '10s',
            maxDelay: '10m',
          },
        },
      }),
    }),
    MailModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfigType>) => {
        const path1 = join(import.meta.dirname, 'mail/templates');
        // const path2 = join(__dirname, 'mail/templates');

        console.log({ path1, dirname: import.meta.dirname });

        const templateDir = join(import.meta.dirname, 'mail/templates');

        const templateFile = join(
          templateDir,
          'auth/email-registration/request-otp.html',
        );

        console.log({
          dirname: import.meta.dirname,
          templateDir,
          templateDirExists: existsSync(templateDir),
          templateFileExists: existsSync(templateFile),
          templateFiles: existsSync(templateDir)
            ? readdirSync(templateDir, { recursive: true })
            : [],
        });

        const paths = [
          '/var/task/src/mail/templates',
          '/var/task/dist/mail/templates',
          '/var/task/mail/templates',
          '/var/task/dist/src/mail/templates',
        ];

        console.log(
          'TEMPLATE PATH CHECK:',
          paths.map((path) => ({
            path,
            exists: existsSync(path),
          })),
        );

        console.log('VAR TASK CONTENTS:', readdirSync('/var/task'));
        console.log('VAR TASK SRC CONTENTS:', readdirSync('/var/task/src'));

        return {
          transport: new ResendTransport({
            apiKey: configService?.getOrThrow('RESEND_API_KEY'),
          }),
          // Development
          // transport: new FileMailTransport({
          //   directory: 'var/email',
          // }),
          templates: new FileTemplateEngine({
            dir: join(import.meta.dirname, 'mail/templates'),
            layout: 'layout',
            cache: configService?.getOrThrow('NODE_ENV') === 'production',
          }),
          from: configService?.getOrThrow('RESEND_EMAIL_FROM'),
        };
      },
      // useFactory: (configService: ConfigService<AppConfigType>) => ({
      //   transport: new ResendTransport({
      //     apiKey: configService?.getOrThrow('RESEND_API_KEY'),
      //   }),
      //   // Development
      //   // transport: new FileMailTransport({
      //   //   directory: 'var/email',
      //   // }),
      //   templates: new FileTemplateEngine({
      //     dir: join(import.meta.dirname, 'mail/templates'),
      //     layout: 'layout',
      //     cache: configService?.getOrThrow('NODE_ENV') === 'production',
      //   }),
      //   from: configService?.getOrThrow('RESEND_EMAIL_FROM'),
      // }),
    }),
    // AuthenticationModule.forRootAsync({
    //   imports: [ConfigModule],
    //   inject: [ConfigService],
    //   useFactory: (configService: ConfigService<AppConfigType>) => ({
    //     // session: {
    //     //   absoluteTtl: 10000, // 10 seconds
    //     //   // absoluteTtl: '14d', // signed out after 14 days, however active
    //     //   // idleTtl: '3d', // or after 3 days without a request
    //     // },
    //     accessToken: {
    //       key: configService?.getOrThrow('JWT_SECRET'),
    //       audience: 'external-apps',
    //     },
    //   }),
    // }),

    // Use for all strategies
    PassportModule,

    //
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,

    // Throttler
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },

    // Register Outbox
    {
      provide: PostgresOutboxStore,
      inject: [getDrizzleToken(), OutboxStorage],
      useFactory: async (db: DatabaseType, outboxStorage: OutboxStorage) => {
        await waitForDatabase(db);
        return new PostgresOutboxStore(
          {
            executor: fromDrizzle(db),
            // migrate: false,
          },
          outboxStorage,
        );
      },
    },

    // Passport Strategy
    JwtStrategy,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // consumer.apply(LoggerMiddleware).forRoutes('*')
  }
}
