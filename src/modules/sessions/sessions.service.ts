import { PasswordHasher } from '@nestjs/authentication';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NonRetryableMessageError, Outbox, OutboxRelay } from '@nestjs/outbox';
import { eq } from 'drizzle-orm';
import { ZodError } from 'zod';
import { AppConfigType } from '../../common/config/app.config.js';
import {
  sessionsTable,
  type DatabaseType,
} from '../../common/databases/drizzle.database.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { JwtCustomService } from '../jwt-custom/jwt-custom.service.js';
import { UtilService } from '../util/util.service.js';

@Injectable()
export class SessionsService {
  constructor(
    @InjectDrizzle()
    private readonly db: DatabaseType,
    private readonly outbox: Outbox,
    private readonly utilService: UtilService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtCustomService: JwtCustomService,
    private readonly outboxRelay: OutboxRelay,
    private readonly configService: ConfigService<AppConfigType>,
  ) {}

  sessionDto(
    session: ApiResponseBodyType['session'],
  ): ApiResponseBodyType['session'] {
    const { extraAccessToken, expiresAt } = session ?? {};
    return {
      extraAccessToken,
      expiresAt,
    };
  }

  async createOtp(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
    // creates otp, sends otp, returns access token

    const { topic } = body?.outbox ?? {};
    const { email, extraScope, extraExpiryMinutes, userId } =
      body?.session ?? {};

    if (!email || !extraScope || !topic) {
      throw new BadRequestException('email, extraScope, topic is required.');
    }

    // session valid
    const sessionA = await this?.db?.query?.sessionsTable?.findFirst({
      where: {
        email,
        scope: extraScope,
        expiresAt: {
          gt: new Date(),
        },
        usedAt: {
          isNull: true,
        },
        sentAt: {
          isNotNull: true,
        },
        ...(userId && { userId }),
      },
      columns: {
        expiresAt: true,
      },
    });
    if (sessionA) {
      const diff = this?.utilService?.differenceVerbose(sessionA?.expiresAt);
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: `Wait for ${diff} before requesting.`,
        },
      ]);
    }

    // session info
    const extraCode = this.utilService?.generateOtp(8);
    const token = await this.passwordHasher?.hash(extraCode);
    const expiresAt = this.utilService?.addMinutes(extraExpiryMinutes ?? 5);
    let sessionB: ApiResponseBodyType['session'][] = [];

    // outbox mail
    await this?.db?.transaction(async (tx) => {
      sessionB = await tx
        ?.insert(sessionsTable)
        ?.values({
          email,
          scope: extraScope,
          expiresAt,
          token,
          userId,
        })
        ?.returning({
          id: sessionsTable?.id,
        });

      await this?.outbox?.add(tx, [
        {
          topic,
          payload: {
            session: {
              id: sessionB?.at(0)?.id,
              email,
              scope: extraScope,
              extraCode,
              userId,
            },
          } satisfies ApiResponseBodyType,
        },
      ]);
    });

    // console.log('NOTIFY');
    // this?.outbox?.notify();
    if (this?.configService?.getOrThrow('NODE_ENV') == 'production') {
      
      console.log('RAN ONCE');
      const res = await this?.outboxRelay?.runOnce();
      console.log('STATS');
      const stats = await this?.outboxRelay?.stats();
      console.log({ res, stats });
    }

    // token
    const extraAccessToken = this?.jwtCustomService?.signin({
      jwtPayload: {
        sessionId: sessionB?.at(0)?.id,
        email,
        scope: extraScope,
        expiresAt,
        userId,
      },
    });

    return {
      session: {
        ...sessionB?.at(0),
        expiresAt,
        extraCode,
        extraAccessToken,
      },
    };
  }

  async checkOtpBeforeOutboxMail(body?: ApiResponseBodyType): Promise<void> {
    const { id, email, scope, userId } = body?.session ?? {};

    if (!id || !email || !scope) {
      throw new BadRequestException('id, email, scope is required.');
    }

    console.log({ checkOTPBEFORE: id, email, scope, userId });

    const session = await this?.db?.query?.sessionsTable?.findFirst({
      where: {
        id,
        email,
        scope,
        expiresAt: {
          gt: new Date(),
        },
        usedAt: {
          isNull: true,
        },
        sentAt: {
          isNull: true,
        },
        ...(userId && { userId }),
      },
      // columns: {
      //   id: true,
      // },
    });

    console.log('[OUTBOX SESSION DEBUG]', {
      requested: {
        id,
        email,
        scope,
        userId,
        now: new Date().toISOString(),
      },
      databaseSession: session
        ? {
            ...session,
            expiresAt: session.expiresAt?.toISOString(),
            usedAt: session.usedAt?.toISOString() ?? null,
            sentAt: session.sentAt?.toISOString() ?? null,
          }
        : null,
    });

    console.log({ session });

    if (!session) {
      throw new NonRetryableMessageError(
        `Sesson-${id} scope-${scope} email-${email} ${userId && `userId-${userId}`} cannot be retried.`,
      );
    }
  }

  async updateOtpAfterOutboxMail(body?: ApiResponseBodyType): Promise<void> {
    const { id, mailId } = body?.session ?? {};

    if (!id) {
      throw new BadRequestException('id, is required.');
    }

    console.log({ updated: id, mailId, session: body?.session });

    await this?.db
      ?.update(sessionsTable)
      ?.set({
        sentAt: new Date(),
        mailId,
      })
      ?.where(eq(sessionsTable?.id, id));
  }

  async verifyOtp(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
    const { extraCode, extraScope, email, scope, id, userId } =
      body?.session ?? {};

    if (
      !extraCode ||
      !extraScope ||
      !id ||
      !email ||
      !scope ||
      extraScope != scope
    ) {
      throw new BadRequestException(
        'extraCode, extraScope, id, email, scope is required. Also extraScope == scope',
      );
    }

    // session valid
    const sessionA = await this?.db?.query?.sessionsTable?.findFirst({
      where: {
        id,
        email,
        scope: extraScope,
        expiresAt: {
          gt: new Date(),
        },
        attampts: {
          lte: 5,
        },
        usedAt: {
          isNull: true,
        },
        sentAt: {
          isNotNull: true,
        },
        ...(userId && { userId }),
      },
      columns: {
        token: true,
        attampts: true,
      },
    });
    if (!sessionA) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['code'],
          message: 'Session is invalid',
        },
      ]);
    }

    // Otp valid
    const compare = await this?.passwordHasher?.verify(
      extraCode,
      sessionA?.token,
    );
    if (!compare) {
      await this?.db
        ?.update(sessionsTable)
        ?.set({
          attampts: (sessionA?.attampts ?? 0) + 1,
        })
        ?.where(eq(sessionsTable?.id, id));

      throw new ZodError([
        {
          code: 'custom',
          path: ['code'],
          message: 'Code is invalid',
        },
      ]);
    }

    // consume session
    const sessionB = await this?.consumeSession({ session: { id } });

    return {
      session: {
        ...sessionA,
        ...sessionB,
      },
    };
  }

  async createSession(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, extraScope, userId, extraExpiryMinutes, extraExpiryDays } =
      body?.session ?? {};

    if (!email || !extraScope) {
      throw new BadRequestException('email, extraScope is required.');
    }

    // create session
    const token = this.utilService?.generateUuid();
    const hashed = await this.passwordHasher?.hash(token);
    const expiresAt = extraExpiryDays
      ? this?.utilService?.addDays(extraExpiryDays)
      : this.utilService?.addMinutes(extraExpiryMinutes ?? 5);

    const session = await this?.db
      ?.insert(sessionsTable)
      ?.values({
        email,
        scope: extraScope,
        expiresAt,
        token: hashed,
        userId,
      })
      .returning({ id: sessionsTable?.id });

    // token
    const extraAccessToken = this?.jwtCustomService?.signin({
      jwtPayload: {
        sessionId: session?.at(0)?.id,
        email,
        scope: extraScope,
        expiresAt,
        token,
        userId,
      },
    });

    return {
      session: {
        ...session?.at(0),
        expiresAt,
        extraAccessToken,
      },
    };
  }

  async verifySession(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { extraScope, id, email, scope, token } = body?.session ?? {};

    if (
      !scope ||
      !id ||
      !email ||
      !extraScope ||
      !token ||
      scope != extraScope
    ) {
      throw new BadRequestException(
        'scope, id, email, extraScope, token is required. Also scope == extraScope',
      );
    }

    // session valid
    const sessionA = await this?.db?.query?.sessionsTable?.findFirst({
      where: {
        id,
        email,
        scope: extraScope,
        expiresAt: {
          gt: new Date(),
        },
        usedAt: {
          isNull: true,
        },
      },
      columns: {
        token: true,
      },
    });
    if (!sessionA) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['name'],
          message: 'Session is invalid.',
        },
      ]);
    }

    // Token valid
    const compare = await this?.passwordHasher?.verify(token, sessionA?.token);
    if (!compare) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['code'],
          message: 'Session is invalid.',
        },
      ]);
    }

    return {
      session: sessionA,
    };
  }

  async verifySessionWithEmail(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { id, email, scope } = body?.session ?? {};

    if (!scope || !id || !email) {
      throw new BadRequestException('scope, id, email is required.');
    }

    // session valid
    const session = await this?.db?.query?.sessionsTable?.findFirst({
      where: {
        id,
        email,
        scope,
        expiresAt: {
          gt: new Date(),
        },
        usedAt: {
          isNull: true,
        },
      },
      columns: {
        token: true,
      },
    });
    if (!session) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['name'],
          message: 'Session is invalid.',
        },
      ]);
    }

    return {
      session,
    };
  }

  async consumeSession(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { id } = body?.session ?? {};

    if (!id) {
      throw new BadRequestException('id is required.');
    }

    // consume session
    const session = await this?.db
      ?.update(sessionsTable)
      ?.set({
        usedAt: new Date(),
      })
      ?.where(eq(sessionsTable?.id, id))
      ?.returning({
        usedAt: sessionsTable?.usedAt,
      });

    return {
      session: session?.at(0),
    };
  }

  // async find(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
  //   const { whereAnd, columns } = body?.session ?? {};
  //   const sessions = await this?.db
  //     ?.select(
  //       columns
  //         ? {
  //             ...(columns?.id && {
  //               id: sessionsTable?.id,
  //             }),
  //             ...(columns?.email && {
  //               email: sessionsTable?.email,
  //             }),
  //             ...(columns?.scope && {
  //               scope: sessionsTable.scope,
  //             }),
  //             ...(columns?.userId && {
  //               userId: sessionsTable?.userId,
  //             }),
  //             ...(columns?.token && {
  //               token: sessionsTable?.token,
  //             }),
  //             ...(columns?.attampts && {
  //               attampts: sessionsTable?.attampts,
  //             }),
  //             ...(columns?.expiresAt && {
  //               expiresAt: sessionsTable?.expiresAt,
  //             }),
  //             ...(columns?.sentAt && {
  //               sentAt: sessionsTable?.sentAt,
  //             }),
  //             ...(columns?.mailId && {
  //               mailId: sessionsTable?.mailId,
  //             }),
  //             ...(columns?.usedAt && {
  //               usedAt: sessionsTable?.usedAt,
  //             }),
  //             ...(columns?.createdAt && {
  //               createdAt: sessionsTable?.createdAt,
  //             }),
  //             ...(columns?.updatedAt && {
  //               updatedAt: sessionsTable?.updatedAt,
  //             }),
  //           }
  //         : {},
  //     )
  //     ?.from(sessionsTable)
  //     ?.where(
  //       whereAnd &&
  //         and(
  //           whereAnd?.id ? eq(sessionsTable?.id, whereAnd?.id) : undefined,
  //           whereAnd?.email
  //             ? eq(sessionsTable?.email, whereAnd?.email)
  //             : undefined,
  //           whereAnd?.scope
  //             ? eq(sessionsTable?.scope, whereAnd?.extraScope as string)
  //             : undefined,
  //         ),
  //     );
  //   return {
  //     sessions,
  //   };
  // }

  // async update(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
  //   const { update, columns, whereAnd } = body?.session ?? {};
  //   const sessions = await this?.db
  //     ?.update(sessionsTable)
  //     ?.set(
  //       update
  //         ? {
  //             ...(update?.attampts && { attampts: update?.attampts }),
  //             ...(update?.mailId && { mailId: update?.mailId }),
  //             ...(update?.sentAt && { sentAt: update?.sentAt }),
  //             ...(update?.usedAt && { usedAt: update?.usedAt }),
  //           }
  //         : {},
  //     )
  //     ?.where(
  //       whereAnd
  //         ? and(
  //             whereAnd?.id ? eq(sessionsTable?.id, whereAnd?.id) : undefined,
  //             whereAnd?.email
  //               ? eq(sessionsTable?.email, whereAnd?.email)
  //               : undefined,
  //           )
  //         : undefined,
  //     )
  //     ?.returning(
  //       columns
  //         ? {
  //             ...(columns?.id && {
  //               id: sessionsTable?.id,
  //             }),
  //             ...(columns?.email && {
  //               email: sessionsTable?.email,
  //             }),
  //             ...(columns?.scope && {
  //               scope: sessionsTable?.scope,
  //             }),
  //             ...(columns?.userId && {
  //               userId: sessionsTable?.userId,
  //             }),
  //             ...(columns?.token && {
  //               token: sessionsTable?.token,
  //             }),
  //             ...(columns?.attampts && {
  //               attampts: sessionsTable?.attampts,
  //             }),
  //             ...(columns?.expiresAt && {
  //               expiresAt: sessionsTable?.expiresAt,
  //             }),
  //             ...(columns?.sentAt && {
  //               sentAt: sessionsTable?.sentAt,
  //             }),
  //             ...(columns?.mailId && {
  //               mailId: sessionsTable?.mailId,
  //             }),
  //             ...(columns?.usedAt && {
  //               usedAt: sessionsTable?.usedAt,
  //             }),
  //             ...(columns?.createdAt && {
  //               createdAt: sessionsTable?.createdAt,
  //             }),
  //             ...(columns?.updatedAt && {
  //               updatedAt: sessionsTable?.updatedAt,
  //             }),
  //           }
  //         : {},
  //     );
  //   return {
  //     sessions,
  //   };
  // }
}
