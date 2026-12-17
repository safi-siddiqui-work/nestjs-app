import { Module } from '@nestjs/common';
import { ChallengesModule } from '../challenges/challenges.module.js';
import { MailerCustomModule } from '../mailer-custom/mailer-custom.module.js';
import { PasskeysModule } from '../passkeys/passkeys.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthHandler } from './auth.handler.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    MailerCustomModule,
    UsersModule,
    SessionsModule,
    ChallengesModule,
    PasskeysModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthHandler],
})
export class AuthModule {}
