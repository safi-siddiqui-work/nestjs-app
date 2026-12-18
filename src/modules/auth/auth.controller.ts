import { Body, Controller, Post } from '@nestjs/common';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { JwtUser } from '../../common/decorators/user.decorator.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import {
  type CreateUserWithEmailDto,
  type CreateUserWithEmailPasskeyDto,
  createUserWithEmailPasskeySchema,
  createUserWithEmailSchema,
  type EmailPasskeyLoginOptionsDto,
  emailPasskeyLoginOptionsSchema,
  type EmailPasskeyLoginVerifyDto,
  emailPasskeyLoginVerifySchema,
  type EmailPasskeyRegisterVerifyDto,
  emailPasskeyRegisterVerifySchema,
  type EmailPasswordDto,
  emailPasswordSchema,
  type RequestOtpDto,
  requestOtpSchema,
  type UpdatePasswordWithEmailDto,
  updatePasswordWithEmailSchema,
  type VerifyOtpDto,
  verifyOtpSchema,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('email-registration/request-otp')
  emailRegistrationRequestOtp(
    @Body({
      schema: requestOtpSchema,
    })
    body: RequestOtpDto,
  ) {
    return this?.authService?.emailRegistrationRequestOtp({
      user: {
        email: body?.email,
      },
    });
  }

  @Auth('EMAIL_REGISTRATION_VERIFY')
  @Post('email-registration/verify-otp')
  emailRegistrationVerifyOtp(
    @Body({
      schema: verifyOtpSchema,
    })
    body: VerifyOtpDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailRegistrationVerifyOtp({
      jwtPayload,
      session: {
        extraCode: body?.code,
      },
    });
  }

  @Auth('EMAIL_REGISTRATION_CREATE')
  @Post('email-registration/create-user')
  emailRegistrationCreateUser(
    @Body({
      schema: createUserWithEmailSchema,
    })
    body: CreateUserWithEmailDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailRegistrationCreateUser({
      user: body,
      jwtPayload,
    });
  }

  @Post('email-passkey-registration/request-otp')
  emailPasskeyRegistrationRequestOtp(
    @Body({
      schema: requestOtpSchema,
    })
    body: RequestOtpDto,
  ) {
    return this?.authService?.emailPasskeyRegistrationRequestOtp({
      user: {
        email: body?.email,
      },
    });
  }

  @Auth('EMAIL_PASSKEY_REGISTRATION_VERIFY')
  @Post('email-passkey-registration/verify-otp')
  emailPasskeyRegistrationVerifyOtp(
    @Body({
      schema: verifyOtpSchema,
    })
    body: VerifyOtpDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailPasskeyRegistrationVerifyOtp({
      jwtPayload,
      session: {
        extraCode: body?.code,
      },
    });
  }

  @Auth('EMAIL_PASSKEY_REGISTRATION_CREATE_USER')
  @Post('email-passkey-registration/create-user')
  emailPasskeyRegistrationCreateUser(
    @Body({
      schema: createUserWithEmailPasskeySchema,
    })
    body: CreateUserWithEmailPasskeyDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailPasskeyRegistrationCreateUser({
      user: body,
      jwtPayload,
    });
  }

  @Auth('EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY')
  @Post('email-passkey-registration/create-passkey/generate-register-options')
  emailPasskeyRegistrationCreatePasskeyGenerateRegisterOptions(
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailPasskeyRegistrationCreatePasskeyGenerateRegisterOptions(
      {
        jwtPayload,
      },
    );
  }

  @Auth('EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY')
  @Post('email-passkey-registration/create-passkey/verify-register-options')
  emailPasskeyRegistrationCreatePasskeyVerifyRegisterOptions(
    @Body({
      schema: emailPasskeyRegisterVerifySchema,
    })
    body: ApiResponseBodyType['passkey'] & EmailPasskeyRegisterVerifyDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailPasskeyRegistrationCreatePasskeyVerifyRegisterOptions(
      {
        jwtPayload,
        passkey: {
          extraRegistrationResponse: body?.extraRegistrationResponse,
        },
      },
    );
  }

  @Post('email-password-login')
  emailPasswordLogin(
    @Body({
      schema: emailPasswordSchema,
    })
    body: EmailPasswordDto,
  ) {
    return this?.authService?.emailPasswordLogin({
      user: body,
    });
  }

  @Post('email-passwordless-login/request-otp')
  emailPasswordlessLoginRequestOtp(
    @Body({
      schema: requestOtpSchema,
    })
    body: RequestOtpDto,
  ) {
    return this?.authService?.emailPasswordlessLoginRequestOtp({
      user: {
        email: body?.email,
      },
    });
  }

  @Auth('EMAIL_PASSWORDLESS_LOGIN_VERIFY')
  @Post('email-passwordless-login/verify-otp')
  emailPasswordlessLoginVerifyOtp(
    @Body({
      schema: verifyOtpSchema,
    })
    body: VerifyOtpDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.emailPasswordlessLoginVerifyOtp({
      jwtPayload,
      session: {
        extraCode: body?.code,
      },
    });
  }

  @Post('email-passkey-login/generate-authenticate-options')
  emailPasskeyLoginGenerateAuthenteOptions(
    @Body({
      schema: emailPasskeyLoginOptionsSchema,
    })
    body: EmailPasskeyLoginOptionsDto,
  ) {
    return this?.authService?.emailPasskeyLoginGenerateAuthenticateOptions({
      passkey: {
        extraUserEmail: body?.extraUserEmail,
      },
    });
  }

  @Post('email-passkey-login/verify-authenticate-options')
  emailPasskeyLoginVerifyAuthenticateOptions(
    @Body({
      schema: emailPasskeyLoginVerifySchema,
    })
    body: ApiResponseBodyType['passkey'] & EmailPasskeyLoginVerifyDto,
  ) {
    return this?.authService?.emailPasskeyLoginVerifyAuthenticateOptions({
      passkey: {
        extraUserEmail: body?.extraUserEmail,
        extraAuthenticationResponseJSON: body?.extraAuthenticationResponseJSON,
      },
    });
  }

  @Post('forgot-password/request-otp')
  forgotPasswordRequestOtp(
    @Body({
      schema: requestOtpSchema,
    })
    body: RequestOtpDto,
  ) {
    return this?.authService?.forgotPasswordRequestOtp({
      user: {
        email: body?.email,
      },
    });
  }

  @Auth('FORGOT_PASSWORD_VERIFY')
  @Post('forgot-password/verify-otp')
  forgotPasswordVerifyOtp(
    @Body({
      schema: verifyOtpSchema,
    })
    body: VerifyOtpDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.forgotPasswordVerifyOtp({
      jwtPayload,
      session: {
        extraCode: body?.code,
      },
    });
  }

  @Auth('FORGOT_PASSWORD_UPDATE')
  @Post('forgot-password/update-password')
  forgotPasswordUpdatePassword(
    @Body({
      schema: updatePasswordWithEmailSchema,
    })
    body: UpdatePasswordWithEmailDto,
    @JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload'],
  ) {
    return this?.authService?.forgotPasswordUpdatePassword({
      user: body,
      jwtPayload,
    });
  }

  @Auth()
  @Post('current-user/me')
  currentUser(@JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload']) {
    return this?.authService?.currentUser({
      jwtPayload,
    });
  }

  @Auth()
  @Post('logout')
  logout(@JwtUser() jwtPayload: ApiResponseBodyType['jwtPayload']) {
    return this?.authService?.logout({
      jwtPayload,
    });
  }
}
