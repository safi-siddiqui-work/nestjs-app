import { Module } from '@nestjs/common';
import { OutboxCustomController } from './outbox-custom.controller.js';
import { OutboxCustomService } from './outbox-custom.service.js';

@Module({
  controllers: [OutboxCustomController],
  providers: [OutboxCustomService],
})
export class OutboxCustomModule {}
