import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OutboxRelay } from '@nestjs/outbox';
import { AppConfigType } from '../../common/config/app.config.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';

@Injectable()
export class OutboxCustomService {
  constructor(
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

    console.log('CRON WORKER STARTED');

    const outboxRelayRunResult = await this.outboxRelay.runOnce();
    const outboxStats = await this.outboxRelay.stats();

    console.log('CRON WORKER FINISHED');

    return {
      outbox: {
        outboxRelayRunResult,
        outboxStats,
      },
    };
  }
}
