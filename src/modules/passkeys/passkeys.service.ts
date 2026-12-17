import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Outbox } from '@nestjs/outbox';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { AppConfigType } from '../../common/config/app.config.js';
import {
  passkeysTable,
  type DatabaseType,
} from '../../common/databases/drizzle.database.js';
import { ApiResponseBodyType } from '../../common/types/api-response-body.type.js';
import { OutboxCustomService } from '../outbox-custom/outbox-custom.service.js';
import { UtilService } from '../util/util.service.js';

@Injectable()
export class PasskeysService {
  private readonly relyingPartyID: string;
  private readonly relyingPartyName: string;
  private readonly appOriginOne: string;

  constructor(
    @InjectDrizzle()
    private readonly db: DatabaseType,
    private readonly outbox: Outbox,
    private readonly outboxCustomService: OutboxCustomService,
    private readonly utilService: UtilService,
    private readonly configService: ConfigService<AppConfigType>,
  ) {
    this.relyingPartyID = this?.configService?.getOrThrow('WEBAUTHN_RP_ID');
    this.relyingPartyName = 'Passwordless Auth';
    this.appOriginOne = this?.configService?.getOrThrow('APP_ORIGIN_ONE');
  }

  passkeyDto(
    passkey: ApiResponseBodyType['passkey'],
  ): ApiResponseBodyType['passkey'] {
    const { extraPublicKeyCredentialCreationOptions } = passkey ?? {};
    return {
      extraPublicKeyCredentialCreationOptions,
    };
  }

  async generateRegisterOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { webauthnUserId, extraUserEmail } = body?.passkey ?? {};

    if (!webauthnUserId || !extraUserEmail) {
      throw new BadRequestException(
        'webauthnUserId, extraUserEmail is required.',
      );
    }

    const extraPublicKeyCredentialCreationOptions =
      await generateRegistrationOptions({
        rpName: this.relyingPartyName,
        rpID: this.relyingPartyID,
        // userID: Buffer.from(webauthnUserId, 'base64url'),
        userID: this?.utilService?.generateBuffer(webauthnUserId),
        userName: extraUserEmail,
        attestationType: 'none',
        authenticatorSelection: {
          residentKey: 'required',
          userVerification: 'required',
        },
        // excludeCredentials: authenticators.map((authenticator) => ({
        //   id: authenticator.credentialId,
        //   transports: authenticator.transports,
        // })),
      });

    return {
      passkey: {
        extraPublicKeyCredentialCreationOptions,
      },
    };
  }

  async verifyRegisterOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const {
      webauthnUserId,
      extraRegistrationResponse,
      extraPublicKeyCredentialCreationOptions,
      userId,
      extraUserEmail,
      extraUserName,
    } = body?.passkey ?? {};
    const { topic } = body?.outbox ?? {};

    if (
      !extraRegistrationResponse ||
      !extraPublicKeyCredentialCreationOptions?.challenge ||
      !webauthnUserId ||
      !extraUserEmail ||
      !extraUserName ||
      !userId ||
      !topic
    ) {
      throw new BadRequestException(
        'extraRegistrationResponse, extraPublicKeyCredentialCreationOptions, webauthnUserId, extraUserEmail, extraUserName, userId, topic is required.',
      );
    }

    const verification = await verifyRegistrationResponse({
      response: extraRegistrationResponse,
      expectedChallenge: extraPublicKeyCredentialCreationOptions?.challenge,
      expectedOrigin: this.appOriginOne,
      expectedRPID: this.relyingPartyID,
      requireUserVerification: true,
    });

    if (!verification?.verified || !verification?.registrationInfo) {
      throw new BadRequestException(
        'verifyRegistrationResponse error occured.',
      );
    }

    let passkey: ApiResponseBodyType['passkey'][] = [];

    // outbox mail
    await this?.db?.transaction(async (tx) => {
      passkey = await tx
        ?.insert(passkeysTable)
        ?.values({
          credentialId: verification?.registrationInfo?.credential?.id,
          credentialPublicKey: this?.utilService?.encodeUnit8Array(
            verification?.registrationInfo?.credential?.publicKey,
          ),
          counter: verification?.registrationInfo?.credential?.counter,
          webauthnUserId,
          userId,
          deviceType: verification?.registrationInfo?.credentialDeviceType,
          isBackedUp: verification?.registrationInfo?.credentialBackedUp,
          transports: JSON.stringify(
            extraRegistrationResponse?.response?.transports,
          ),
        })
        .returning({
          id: passkeysTable?.id,
        });

      await this?.outbox?.add(tx, [
        {
          topic,
          payload: {
            user: {
              email: extraUserEmail,
              name: extraUserName,
            },
          } satisfies ApiResponseBodyType,
        },
      ]);
    });

    await this?.outboxCustomService?.runOutboxProcess();

    return {
      passkey: passkey?.at(0),
    };
  }
}
