import { OutboxRelayRunResult, OutboxStats } from '@nestjs/outbox';
import {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
} from '@simplewebauthn/server';
import {
  ChallengeType,
  PasskeyType,
  SessionType,
  UserType,
} from '../databases/drizzle.database.js';
import { Nullable } from './api-response.type.js';

export type ApiResponseBodyType = {
  user?: UserExtendedType;
  users?: UserExtendedType[];
  session?: SessionExtendedType;
  sessions?: SessionExtendedType[];
  jwtPayload?: JwtPayloadType;
  outbox?: OutboxType;
  passkey?: PasskeyExtendedType;
  challenge?: ChallengeExtendedType;
};

type JwtPayloadType = {
  // sub?: string;
  sessionId?: number;
  userId?: Nullable<number>;
  email?: string;
  // scope?: string;
  scope?: SessionScopeType;
  expiresAt?: Date;
  token?: string;
};

export type SessionScopeType =
  | 'EMAIL_REGISTRATION_VERIFY'
  | 'EMAIL_REGISTRATION_CREATE'
  | 'EMAIL_PASSKEY_REGISTRATION_VERIFY'
  | 'EMAIL_PASSKEY_REGISTRATION_CREATE_USER'
  | 'EMAIL_PASSKEY_REGISTRATION_CREATE_PASSKEY'
  | 'EMAIL_PASSWORDLESS_LOGIN_VERIFY'
  | 'FORGOT_PASSWORD_VERIFY'
  | 'FORGOT_PASSWORD_UPDATE'
  | 'USER_LOGIN';

// type SessionTypeV1 = Partial<SessionType> & {};

type SessionExtendedType = Partial<SessionType> & {
  extraScope?: SessionScopeType;
  extraExpiryMinutes?: number;
  extraExpiryDays?: number;
  extraCode?: string;
  extraAccessToken?: string;
  // columns?: Partial<Record<keyof SessionTypeV1, boolean>>;
  // whereAnd?: Partial<SessionTypeV1>;
  // update?: Partial<SessionTypeV1>;
  // extraPasskeyOptions?: PublicKeyCredentialCreationOptionsJSON;
};

type OutboxType = {
  topic?: string;
  authorization?: string;
  outboxRelayRunResult?: OutboxRelayRunResult;
  outboxStats?: OutboxStats;
};

type UserExtendedType = Partial<UserType> & {
  // columns?: Partial<Record<keyof UserType, boolean>>;
  // whereAnd?: Partial<UserType>;
};

type PasskeyExtendedType = Partial<PasskeyType> & {
  extraPublicKeyCredentialCreationOptions?: Partial<PublicKeyCredentialCreationOptionsJSON>;
  extraRegistrationResponse?: RegistrationResponseJSON;
  extraPublicKeyCredentialRequestOptionsJSON?: Partial<PublicKeyCredentialRequestOptionsJSON>;
  extraAuthenticationResponseJSON?: AuthenticationResponseJSON;
  // extraWebauthnId?: Nullable<string>;
  extraUserEmail?: string;
  extraUserName?: Nullable<string>;
  // extraExpiryMinutes?: number;
  // extraExpiryDays?: number;
  // extraCode?: string;
  // extraAccessToken?: string;
  // columns?: Partial<Record<keyof SessionTypeV1, boolean>>;
  // whereAnd?: Partial<SessionTypeV1>;
  // update?: Partial<SessionTypeV1>;
  // extraPasskeyOptions?: PublicKeyCredentialCreationOptionsJSON;
};

export type ChallengeScopeType = 'PASSKEY_REGISTER' | 'PASSKEY_AUTHENTICATE';

type ChallengeExtendedType = Partial<ChallengeType> & {
  extraScope?: ChallengeScopeType;
  extraExpiryMinutes?: number;
  // extraExpiryDays?: number;
  // extraCode?: string;
  // extraAccessToken?: string;
  // columns?: Partial<Record<keyof SessionTypeV1, boolean>>;
  // whereAnd?: Partial<SessionTypeV1>;
  // update?: Partial<SessionTypeV1>;
  // extraPasskeyOptions?: PublicKeyCredentialCreationOptionsJSON;
};
