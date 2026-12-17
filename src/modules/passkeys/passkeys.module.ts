import { Module } from '@nestjs/common';
import { OutboxCustomModule } from '../outbox-custom/outbox-custom.module.js';
import { UtilModule } from '../util/util.module.js';
import { PasskeysService } from './passkeys.service.js';

@Module({
  imports: [UtilModule, OutboxCustomModule],
  exports: [PasskeysService],
  providers: [PasskeysService],
})
export class PasskeysModule {}
