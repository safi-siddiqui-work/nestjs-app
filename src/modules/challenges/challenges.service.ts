import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import {
  challengesTable,
  type DatabaseType,
} from '../../common/databases/drizzle.database.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { UtilService } from '../util/util.service.js';

@Injectable()
export class ChallengesService {
  constructor(
    @InjectDrizzle()
    private readonly db: DatabaseType,
    private readonly utilService: UtilService,
  ) {}

  challengeDto(
    challenge: ApiResponseBodyType['challenge'],
  ): ApiResponseBodyType['challenge'] {
    const {} = challenge ?? {};
    return {};
  }

  async create(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
    const { email, extraScope, extraExpiryMinutes, userId, secret } =
      body?.challenge ?? {};

    if (!email || !extraScope || !secret) {
      throw new BadRequestException('email, extraScope, secret is required.');
    }

    const expiresAt = this.utilService?.addMinutes(extraExpiryMinutes ?? 5);
    // const challenge: ApiResponseBodyType['session'][] = [];
    const challenge = await this?.db
      ?.insert(challengesTable)
      ?.values({
        email,
        scope: extraScope,
        expiresAt,
        secret,
        userId,
      })
      ?.returning({
        id: challengesTable?.id,
      });

    return {
      challenge: challenge?.at(0),
    };
  }

  async verify(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
    const { email, extraScope, userId } = body?.challenge ?? {};

    if (!email || !extraScope) {
      throw new BadRequestException('email, extraScope is required.');
    }

    const challenge = await this?.db?.query?.challengesTable?.findFirst({
      where: {
        email,
        scope: extraScope,
        expiresAt: {
          gt: new Date(),
        },
        usedAt: {
          isNull: true,
        },
        ...(userId && { userId }),
      },
      orderBy: {
        createdAt: 'desc',
      },
      columns: {
        id: true,
        secret: true,
      },
    });
    if (!challenge) {
      throw new BadRequestException('Challenge has expired.');
    }

    return {
      challenge,
    };
  }

  async consume(body?: ApiResponseBodyType): Promise<void> {
    const { id } = body?.challenge ?? {};

    if (!id) {
      throw new BadRequestException('id is required.');
    }

    await this?.db
      ?.update(challengesTable)
      ?.set({
        usedAt: new Date(),
      })
      ?.where(eq(challengesTable?.id, id));
  }
}
