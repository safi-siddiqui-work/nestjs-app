import { OutboxRelayRunResult, OutboxStats } from '@nestjs/outbox';
import { SessionType, UserType } from '../databases/drizzle.database.js';
import { Nullable } from './api-response.type.js';

export type ApiResponseBodyType = {
  user?: UserExtendedType;
  users?: UserExtendedType[];
  session?: SessionExtendedType;
  sessions?: SessionExtendedType[];
  jwtPayload?: JwtPayloadType;
  outbox?: OutboxType;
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
  | 'EMAIL_PASSWORDLESS_LOGIN_VERIFY'
  | 'FORGOT_PASSWORD_VERIFY'
  | 'FORGOT_PASSWORD_UPDATE'
  | 'USER_LOGIN';

type SessionTypeV1 = Partial<SessionType> & {};

type SessionExtendedType = Partial<SessionTypeV1> & {
  extraScope?: SessionScopeType;
  extraExpiryMinutes?: number;
  extraExpiryDays?: number;
  extraCode?: string;
  extraAccessToken?: string;
  // columns?: Partial<Record<keyof SessionTypeV1, boolean>>;
  // whereAnd?: Partial<SessionTypeV1>;
  // update?: Partial<SessionTypeV1>;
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
