import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Outbox, OutboxRelay } from '@nestjs/outbox';
import { AppConfigType } from '../../common/config/app.config.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';

@Injectable()
export class OutboxCustomService {
  constructor(
    private readonly outbox: Outbox,
    private readonly outboxRelay: OutboxRelay,
    private readonly configService: ConfigService<AppConfigType>,
  ) {}

  async cronJobSendMail(
    body: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { authorization } = body?.outbox ?? {};
    const secret = this?.configService?.getOrThrow('OUTBOX_SECRET');

    if (!authorization || !secret) {
      throw new BadRequestException('authorization, secret is required');
    }

    if (authorization != `Bearer ${secret}`) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const outboxRelayRunResult = await this.outboxRelay.runOnce();
    const outboxStats = await this.outboxRelay.stats();

    return {
      outbox: {
        outboxRelayRunResult,
        outboxStats,
      },
    };
  }

  async runOutboxProcess() {
    if (this?.configService?.getOrThrow('NODE_ENV') == 'production') {
      // direct alternative for running realy in process
      await this?.outboxRelay?.runOnce();
      await this?.outboxRelay?.stats();
    } else {
      // Upon schedules and cron in prod
      // In dev works fine
      this?.outbox?.notify();
    }
  }

  /*
  Vercel only allow 15 minutes schedules on hobby plan
  "schedules": {
    "outbox-cron-job-send-mail": {
      "schedule": "15 * * * *",
      "path": "/outbox/cron-job/send-mail",
      "requestMethod": "GET"
    }
  }
   */
}
