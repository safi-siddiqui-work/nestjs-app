import { Injectable } from '@nestjs/common';
import { OutboxConstants } from '../../common/constants/outbox.constants.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
  ) {}

  async emailRegistrationRequestOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email } = body?.user ?? {};

    // unique user
    await this?.usersService?.emailMustBeUnique({
      user: {
        email,
      },
    });

    // send otp
    const sessionRes = await this?.sessionsService?.createOtp({
      session: {
        email,
        extraScope: 'EMAIL_REGISTRATION_VERIFY',
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailRegistrationRequest,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionRes?.session),
    };
  }

  async emailRegistrationVerifyOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, scope, sessionId } = body?.jwtPayload ?? {};
    const { extraCode } = body?.session ?? {};

    // user unique
    await this?.usersService?.emailMustBeUnique({
      user: {
        email,
      },
    });

    // verify otp
    await this?.sessionsService?.verifyOtp({
      session: {
        id: sessionId,
        email,
        scope,
        extraCode,
        extraScope: 'EMAIL_REGISTRATION_VERIFY',
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        email,
        extraScope: 'EMAIL_REGISTRATION_CREATE',
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async emailRegistrationCreateUser(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, sessionId, scope, token } = body?.jwtPayload ?? {};
    const { name, username, password } = body?.user ?? {};

    // user unique
    await this?.usersService?.emailMustBeUnique({ user: { email } });

    // unique username
    await this?.usersService?.usernameMustBeUnique({ user: { username } });

    // verify session
    await this?.sessionsService?.verifySession({
      session: {
        id: sessionId,
        email,
        scope,
        token,
        extraScope: 'EMAIL_REGISTRATION_CREATE',
      },
    });

    // create user
    const userRes = await this?.usersService?.createUserWithEmailPassword({
      user: {
        email,
        name,
        username,
        password,
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailRegistrationCreate,
      },
    });

    // consume session
    await this?.sessionsService?.consumeSession({
      session: {
        id: sessionId,
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        userId: userRes?.user?.id,
        email,
        extraScope: 'USER_LOGIN',
        extraExpiryDays: 7,
      },
    });

    return {
      user: this?.usersService?.userDto(userRes?.user),
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async emailPasswordLogin(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, password } = body?.user ?? {};

    const userRes = await this?.usersService?.checkEmailPassword({
      user: {
        email,
        password,
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        userId: userRes?.user?.id,
        email,
        extraScope: 'USER_LOGIN',
        extraExpiryDays: 7,
      },
    });

    return {
      user: this?.usersService?.userDto(userRes?.user),
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async emailPasswordlessLoginRequestOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email } = body?.user ?? {};

    // valid user
    const userRes = await this?.usersService?.emailMustExist({
      user: {
        email,
      },
    });

    // send otp
    const sessionRes = await this?.sessionsService?.createOtp({
      session: {
        email,
        extraScope: 'EMAIL_PASSWORDLESS_LOGIN_VERIFY',
        userId: userRes?.user?.id,
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailPasswordlessLoginRequest,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionRes?.session),
    };
  }

  async emailPasswordlessLoginVerifyOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, userId, sessionId, scope } = body?.jwtPayload ?? {};
    const { extraCode } = body?.session ?? {};

    // user exists
    await this?.usersService?.emailMustExist({
      user: {
        email,
      },
    });

    // verify otp
    await this?.sessionsService?.verifyOtp({
      session: {
        id: sessionId,
        email,
        scope,
        extraCode,
        userId,
        extraScope: 'EMAIL_PASSWORDLESS_LOGIN_VERIFY',
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        userId,
        email,
        extraScope: 'USER_LOGIN',
        extraExpiryDays: 7,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async forgotPasswordRequestOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email } = body?.user ?? {};

    // valid user
    const userRes = await this?.usersService?.emailMustExist({
      user: {
        email,
      },
    });

    // send otp
    const sessionRes = await this?.sessionsService?.createOtp({
      session: {
        email,
        extraScope: 'FORGOT_PASSWORD_VERIFY',
        userId: userRes?.user?.id,
      },
      outbox: {
        topic: OutboxConstants?.auth?.forgotPasswordRequest,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionRes?.session),
    };
  }

  async forgotPasswordVerifyOtp(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, scope, sessionId, userId } = body?.jwtPayload ?? {};
    const { extraCode } = body?.session ?? {};

    // user exists
    await this?.usersService?.emailMustExist({
      user: {
        email,
      },
    });

    // verify otp
    await this?.sessionsService?.verifyOtp({
      session: {
        id: sessionId,
        email,
        scope,
        extraCode,
        userId,
        extraScope: 'FORGOT_PASSWORD_VERIFY',
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        email,
        extraScope: 'FORGOT_PASSWORD_UPDATE',
        userId,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async forgotPasswordUpdatePassword(
    body?: ApiResponseBodyType,
  ): Promise<void> {
    const { email, scope, sessionId, userId, token } = body?.jwtPayload ?? {};
    const { password } = body?.user ?? {};

    // user exists
    await this?.usersService?.emailMustExist({
      user: {
        email,
      },
    });

    // verify otp
    await this?.sessionsService?.verifySession({
      session: {
        id: sessionId,
        email,
        scope,
        extraScope: 'FORGOT_PASSWORD_UPDATE',
        userId,
        token,
      },
    });

    // update password
    await this?.usersService?.updatePasswordWithEmail({
      user: {
        email,
        password,
        ...(userId && { id: userId }),
      },
      outbox: {
        topic: OutboxConstants?.auth?.forgotPasswordUpdate,
      },
    });

    // consume session
    await this?.sessionsService?.consumeSession({
      session: {
        id: sessionId,
      },
    });
  }

  async currentUser(body?: ApiResponseBodyType): Promise<ApiResponseBodyType> {
    const { email, expiresAt } = body?.jwtPayload ?? {};

    return {
      user: this?.usersService?.userDto({
        email,
      }),
      session: this?.sessionsService?.sessionDto({
        expiresAt,
      }),
    };
  }

  async logout(body?: ApiResponseBodyType): Promise<void> {
    const { sessionId, scope, email } = body?.jwtPayload ?? {};

    await this?.sessionsService?.verifySessionWithEmail({
      session: {
        id: sessionId,
        scope,
        email,
      },
    });

    await this?.sessionsService?.consumeSession({
      session: {
        id: sessionId,
      },
    });
  }
}
