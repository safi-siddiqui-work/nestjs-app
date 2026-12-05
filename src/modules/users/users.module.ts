import { PasswordHasher } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { OutboxCustomModule } from '../outbox-custom/outbox-custom.module.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [OutboxCustomModule],
  exports: [UsersService],
  providers: [UsersService, PasswordHasher],
})
export class UsersModule {}
