import { Injectable } from '@nestjs/common';
import { OutboxConstants } from '../../common/constants/outbox.constants.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { PasskeysService } from '../passkeys/passkeys.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
    private readonly challengesService: ChallengesService,
    private readonly passkeysService: PasskeysService,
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
    const userRes = await this?.usersService?.createUserWithEmail({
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

  async emailPasskeyRegistrationRequestOtp(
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
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_VERIFY',
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailPasskeyRegistrationRequest,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionRes?.session),
    };
  }

  async emailPasskeyRegistrationVerifyOtp(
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
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_VERIFY',
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        email,
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_CREATE_USER',
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async emailPasskeyRegistrationCreateUser(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, sessionId, scope, token } = body?.jwtPayload ?? {};
    const { name, username } = body?.user ?? {};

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
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_CREATE_USER',
      },
    });

    // create user
    const userRes = await this?.usersService?.createUserWithEmail({
      user: {
        email,
        name,
        username,
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailPasskeyRegistrationCreateUser,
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
        email,
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY',
        userId: userRes?.user?.id,
        extraExpiryMinutes: 10, // First-time prerequisites: Enabling 2FA, turning on iCloud Keychain or Windows Hello, pairing Bluetooth across devices, or re-authenticating after a timeout adds friction
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
    };
  }

  async emailPasskeyRegistrationCreatePasskeyGenerateRegisterOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, sessionId, scope, token, userId } = body?.jwtPayload ?? {};

    // user exist
    const userRes = await this?.usersService?.userDetailsByEmail({
      user: { email },
    });

    // verify session
    await this?.sessionsService?.verifySession({
      session: {
        id: sessionId,
        email,
        scope,
        token,
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY',
        userId,
      },
    });

    const passkeysRes = await this?.passkeysService?.generateRegisterOptions({
      passkey: {
        extraUserEmail: email,
        webauthnUserId: userRes?.user?.webAuthnId,
        userId,
      },
    });

    await this?.challengesService?.create({
      challenge: {
        userId,
        email,
        extraScope: 'PASSKEY_REGISTER',
        secret:
          passkeysRes?.passkey?.extraPublicKeyCredentialCreationOptions
            ?.challenge,
      },
    });

    return {
      passkey: this?.passkeysService?.passkeyDto(passkeysRes?.passkey),
    };
  }

  async emailPasskeyRegistrationCreatePasskeyVerifyRegisterOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { email, sessionId, scope, token, userId } = body?.jwtPayload ?? {};
    const { extraRegistrationResponse } = body?.passkey ?? {};

    // verify session
    await this?.sessionsService?.verifySession({
      session: {
        id: sessionId,
        email,
        scope,
        token,
        extraScope: 'EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY',
        userId,
      },
    });

    // user exist
    const userRes = await this?.usersService?.userDetailsByEmail({
      user: { email },
    });

    // verify challenge
    const challengeResA = await this?.challengesService?.verify({
      challenge: {
        userId,
        email,
        extraScope: 'PASSKEY_REGISTER',
      },
    });

    // verify and create passkey
    await this?.passkeysService?.verifyRegisterOptions({
      passkey: {
        userId,
        extraUserEmail: email,
        extraUserName: userRes?.user?.name,
        webauthnUserId: userRes?.user?.webAuthnId,
        extraPublicKeyCredentialCreationOptions: {
          challenge: challengeResA?.challenge?.secret,
        },
        extraRegistrationResponse,
      },
      outbox: {
        topic: OutboxConstants?.auth?.emailPasskeyRegistrationCreatePasskey,
      },
    });

    // expire challenge
    await this?.challengesService?.consume({
      challenge: {
        id: challengeResA?.challenge?.id,
      },
    });

    // consume session
    await this?.sessionsService?.consumeSession({
      session: {
        id: sessionId,
      },
    });

    // create session
    const sessionRes = await this?.sessionsService?.createSession({
      session: {
        userId: userRes?.user?.id,
        email,
        extraScope: 'USER_LOGIN',
        extraExpiryDays: 7,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionRes?.session),
      user: this?.usersService?.userDto(userRes?.user),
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
    const userRes = await this?.usersService?.userDetailsByEmail({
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
      user: this?.usersService?.userDto(userRes?.user),
    };
  }

  async emailPasskeyLoginGenerateAuthenticateOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { extraUserEmail } = body?.passkey ?? {};

    // user exist
    const userRes = await this?.usersService?.emailMustExist({
      user: { email: extraUserEmail },
    });

    // passkey options
    const passkeysRes =
      await this?.passkeysService?.generateAuthenticateOptions({
        passkey: {
          userId: userRes?.user?.id,
          // extraUserEmail,
        },
      });

    // create challenge
    await this?.challengesService?.create({
      challenge: {
        userId: userRes?.user?.id,
        email: extraUserEmail,
        extraScope: 'PASSKEY_AUTHENTICATE',
        secret:
          passkeysRes?.passkey?.extraPublicKeyCredentialRequestOptionsJSON
            ?.challenge,
      },
    });

    return {
      passkey: this?.passkeysService?.passkeyDto(passkeysRes?.passkey),
    };
  }

  async emailPasskeyLoginVerifyAuthenticateOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { extraUserEmail, extraAuthenticationResponseJSON } =
      body?.passkey ?? {};

    // user exist
    const userRes = await this?.usersService?.userDetailsByEmail({
      user: { email: extraUserEmail },
    });

    // verify challenge
    const challengeRes = await this?.challengesService?.verify({
      challenge: {
        userId: userRes?.user?.id,
        email: extraUserEmail,
        extraScope: 'PASSKEY_AUTHENTICATE',
      },
    });

    // verify passkey
    await this?.passkeysService?.verifyAuthenticateOptions({
      passkey: {
        // extraUserEmail,
        extraAuthenticationResponseJSON,
        extraPublicKeyCredentialRequestOptionsJSON: {
          challenge: challengeRes?.challenge?.secret,
        },
        userId: userRes?.user?.id,
      },
    });

    // challenge consume
    await this?.challengesService?.consume({
      challenge: {
        id: challengeRes?.challenge?.id,
      },
    });

    // create session
    const sessionResB = await this?.sessionsService?.createSession({
      session: {
        userId: userRes?.user?.id,
        email: extraUserEmail,
        extraScope: 'USER_LOGIN',
        extraExpiryDays: 7,
      },
    });

    return {
      session: this?.sessionsService?.sessionDto(sessionResB?.session),
      user: this?.usersService?.userDto(userRes?.user),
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
