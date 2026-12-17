import { PasswordHasher } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { OutboxCustomModule } from '../outbox-custom/outbox-custom.module.js';
import { UtilModule } from '../util/util.module.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [OutboxCustomModule, UtilModule],
  exports: [UsersService],
  providers: [UsersService, PasswordHasher],
})
export class UsersModule {}
