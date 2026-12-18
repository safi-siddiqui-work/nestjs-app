import { PasswordHasher } from '@nestjs/authentication';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Outbox } from '@nestjs/outbox';
import { and, eq } from 'drizzle-orm';
import { ZodError } from 'zod';
import {
  usersTable,
  type DatabaseType,
} from '../../common/databases/drizzle.database.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { OutboxCustomService } from '../outbox-custom/outbox-custom.service.js';
import { UtilService } from '../util/util.service.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectDrizzle()
    private readonly db: DatabaseType,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: Outbox,
    private readonly outboxCustomService: OutboxCustomService,
    private readonly utilService: UtilService,
  ) {}

  userDto(user: ApiResponseBodyType['user']): ApiResponseBodyType['user'] {
    const { email, name, username } = user ?? {};
    return {
      email,
      name,
      username,
    };
  }

  async emailMustBeUnique(body?: ApiResponseBodyType) {
    const { email } = body?.user ?? {};
    const userExist = await this?.db?.query?.usersTable?.findFirst({
      where: {
        email,
      },
      columns: {
        email: true,
      },
    });
    if (userExist) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email is already taken.',
        },
      ]);
    }
  }

  async emailMustExist(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email } = body?.user ?? {};
    const user = await this?.db?.query?.usersTable?.findFirst({
      where: {
        email,
      },
      columns: {
        id: true,
      },
    });
    if (!user) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email does not exist.',
        },
      ]);
    }

    return {
      user,
    };
  }

  async usernameMustBeUnique(body?: ApiResponseBodyType) {
    const { username } = body?.user ?? {};
    const userExist = await this?.db?.query?.usersTable?.findFirst({
      where: {
        username,
      },
      columns: {
        username: true,
      },
    });
    if (userExist) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['username'],
          message: 'Username is already taken.',
        },
      ]);
    }
  }

  async createUserWithEmail(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { topic } = body?.outbox ?? {};
    const { name, username, password, email } = body?.user ?? {};

    if (!name || !username || !email || !topic) {
      throw new BadRequestException(
        'name, username, email, topic is required.',
      );
    }

    // webAuthnId
    const webAuthnId = this?.utilService?.generateRandomBytesString();

    // create user
    const hashed = password
      ? await this?.passwordHasher?.hash(password)
      : undefined;
    let user: ApiResponseBodyType['user'][] = [];

    // outbox mail
    await this?.db?.transaction(async (tx) => {
      user = await tx
        ?.insert(usersTable)
        ?.values({
          email,
          name,
          username,
          password: hashed,
          webAuthnId,
        })
        .returning({
          id: usersTable?.id,
          email: usersTable?.email,
          username: usersTable?.username,
          name: usersTable?.name,
          password: usersTable?.password,
          webAuthnId: usersTable?.webAuthnId,
        });

      await this?.outbox?.add(tx, [
        {
          topic,
          payload: {
            user: {
              email,
              name,
              username,
            },
          } satisfies ApiResponseBodyType,
        },
      ]);
    });

    // this?.outbox?.notify();
    await this?.outboxCustomService?.runOutboxProcess();

    return {
      user: user?.at(0),
    };
  }

  async checkEmailPassword(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, password } = body?.user ?? {};

    if (!email || !password) {
      throw new BadRequestException('email, password is required.');
    }

    const userExist = await this?.db?.query?.usersTable?.findFirst({
      where: {
        email,
      },
      columns: {
        id: true,
        password: true,
      },
    });
    if (!userExist) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email is invalid.',
        },
      ]);
    }

    // exist user
    const compare = await this?.passwordHasher?.verify(
      password,
      userExist?.password,
    );
    if (!compare) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Credentials are incorrect.',
        },
      ]);
    }

    if (this?.passwordHasher?.needsRehash(userExist?.password ?? '')) {
      await this?.db
        ?.update(usersTable)
        ?.set({
          password: await this?.passwordHasher?.hash(password),
        })
        ?.where(eq(usersTable?.id, userExist?.id));
    }

    return {
      user: userExist,
    };
  }

  async updatePasswordWithEmail(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, password, id } = body?.user ?? {};
    const { topic } = body?.outbox ?? {};

    if (!email || !password || !id || !topic) {
      throw new BadRequestException('email, password, id, topic is required.');
    }

    const userExist = await this?.db?.query?.usersTable?.findFirst({
      where: {
        id,
        email,
      },
      columns: {
        password: true,
        name: true,
      },
    });
    if (!userExist) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email is invalid.',
        },
      ]);
    }

    // outbox mail
    await this?.db?.transaction(async (tx) => {
      await tx
        ?.update(usersTable)
        ?.set({
          password: await this?.passwordHasher?.hash(password),
        })
        ?.where(and(eq(usersTable?.id, id), eq(usersTable?.email, email)));

      await this?.outbox?.add(tx, [
        {
          topic,
          payload: {
            user: {
              email,
              name: userExist?.name,
            },
          } satisfies ApiResponseBodyType,
        },
      ]);
    });

    await this?.outboxCustomService?.runOutboxProcess();

    return {
      user: userExist,
    };
  }

  async userDetailsByEmail(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email } = body?.user ?? {};

    if (!email) {
      throw new BadRequestException('email is required.');
    }

    const userExist = await this?.db?.query?.usersTable?.findFirst({
      where: {
        email,
      },
      columns: {
        id: true,
        email: true,
        username: true,
        name: true,
        webAuthnId: true,
        // password: true,
      },
    });
    if (!userExist) {
      throw new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email is invalid.',
        },
      ]);
    }

    return {
      user: userExist,
    };
  }
}

// async find(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
//   const { whereAnd, columns } = body?.user ?? {};

//   const users = await this?.db
//     ?.select(
//       columns
//         ? {
//             ...(columns?.id && { id: usersTable?.id }),
//             ...(columns?.email && { email: usersTable?.email }),
//             ...(columns?.name && { name: usersTable?.name }),
//             ...(columns?.username && { username: usersTable?.username }),
//             ...(columns?.password && { password: usersTable?.password }),
//           }
//         : {},
//     )
//     ?.from(usersTable)
//     ?.where(
//       whereAnd
//         ? and(
//             whereAnd?.id ? eq(usersTable?.id, whereAnd?.id) : undefined,
//             whereAnd?.email
//               ? eq(usersTable?.email, whereAnd?.email)
//               : undefined,
//           )
//         : undefined,
//     );

//   return {
//     users,
//   };
// }
