import { Controller, Get, Headers } from '@nestjs/common';
import { OutboxCustomService } from './outbox-custom.service.js';

@Controller('outbox')
export class OutboxCustomController {
  constructor(private readonly outboxCustomService: OutboxCustomService) {}

  @Get('cron-job/send-mail')
  cronJobSendMail(@Headers('authorization') authorization?: string) {
    return this?.outboxCustomService?.cronJobSendMail({
      outbox: {
        authorization,
      },
    });
  }
}
