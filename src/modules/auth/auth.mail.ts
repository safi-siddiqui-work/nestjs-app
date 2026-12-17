import { Injectable } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';
import { MailConstants } from '../../common/constants/mail.constants.js';
import { type ApiResponseBodyType } from '../../common/types/api-response-body.type.js';

@Injectable()
export class EmailRegistrationRequestOtpMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: 'Email Registration',
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailRegistration?.folder}/${MailConstants?.auth?.emailRegistration?.requestOtp}`,
      context: payload,
    };
  }
}

@Injectable()
export class EmailRegistrationCreateUserMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: `Welcome ${payload?.user?.name}`,
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailRegistration?.folder}/${MailConstants?.auth?.emailRegistration?.createUser}`,
      context: payload,
    };
  }
}

@Injectable()
export class EmailPasskeyRegistrationRequestOtpMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: 'Email Passkey Registration',
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.requestOtp}`,
      context: payload,
    };
  }
}

@Injectable()
export class EmailPasskeyRegistrationCreateUserMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: `Welcome ${payload?.user?.name}`,
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.createUser}`,
      context: payload,
    };
  }
}

@Injectable()
export class EmailPasskeyRegistrationCreatePasskeyMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: `Passkey Registered`,
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.folder}/${MailConstants?.auth?.emailPasskeyRegistration?.createPasskey}`,
      context: payload,
    };
  }
}

@Injectable()
export class EmailPasswordlessLoginRequestOtpMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: 'Passwordless Login',
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.emailPasswordlessLogin?.folder}/${MailConstants?.auth?.emailPasswordlessLogin?.requestOtp}`,
      context: payload,
    };
  }
}

@Injectable()
export class ForgotPasswordRequestOtpMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: 'Forgot Password',
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.forgotPassword?.folder}/${MailConstants?.auth?.forgotPassword?.requestOtp}`,
      context: payload,
    };
  }
}

@Injectable()
export class ForgotPasswordUpdatePasswordMail implements Mailable<ApiResponseBodyType> {
  render(payload: ApiResponseBodyType) {
    return {
      subject: 'Password Updated',
      template: `${MailConstants?.auth?.folder}/${MailConstants?.auth?.forgotPassword?.folder}/${MailConstants?.auth?.forgotPassword?.updatePassword}`,
      context: payload,
    };
  }
}
