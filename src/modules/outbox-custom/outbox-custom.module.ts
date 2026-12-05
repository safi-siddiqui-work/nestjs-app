import { Module } from '@nestjs/common';
import { OutboxCustomService } from './outbox-custom.service.js';

@Module({
  exports: [OutboxCustomService],
  providers: [OutboxCustomService],
})
export class OutboxCustomModule {}
