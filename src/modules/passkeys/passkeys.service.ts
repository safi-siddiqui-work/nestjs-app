import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Outbox } from '@nestjs/outbox';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { eq } from 'drizzle-orm';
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
    const {
      extraPublicKeyCredentialCreationOptions,
      extraPublicKeyCredentialRequestOptionsJSON,
    } = passkey ?? {};
    return {
      extraPublicKeyCredentialCreationOptions,
      extraPublicKeyCredentialRequestOptionsJSON,
    };
  }

  // async generateRegisterOptions(
  //   body?: ApiResponseBodyType,
  // ): Promise<ApiResponseBodyType> {
  //   const { webauthnUserId, extraUserEmail, userId } = body?.passkey ?? {};

  private async getPasskeyCredentials(
    body?: ApiResponseBodyType,
  ): Promise<{ id: string; transports: string[] }[]> {
    const { userId } = body?.passkey ?? {};

    if (!userId) {
      throw new BadRequestException('userId is required.');
    }

    const passkeys = await this?.db?.query?.passkeysTable?.findMany({
      where: {
        userId,
      },
      columns: {
        credentialId: true,
        transports: true,
      },
    });

    const result = passkeys?.map((passkey) => ({
      id: passkey?.credentialId ?? '',
      transports: JSON.parse(passkey?.transports ?? '[]'),
    }));

    return result;
  }

  async generateRegisterOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const { webauthnUserId, extraUserEmail, userId } = body?.passkey ?? {};

    if (!webauthnUserId || !extraUserEmail || !userId) {
      throw new BadRequestException(
        'webauthnUserId, extraUserEmail, userId is required.',
      );
    }

    const excludeCredentials = await this?.getPasskeyCredentials(body);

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
        excludeCredentials,
        // excludeCredentials: passkeys?.map((passkey) => ({
        //   id: passkey?.credentialId ?? '',
        //   transports: JSON.parse(passkey?.transports ?? '[]'),
        // })), // Not to register existing credential again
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

  async generateAuthenticateOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    // const { userId } = body?.passkey ?? {};

    const allowCredentials = await this?.getPasskeyCredentials(body);

    const extraPublicKeyCredentialRequestOptionsJSON =
      await generateAuthenticationOptions({
        rpID: this.relyingPartyID,
        allowCredentials, // retrieve only user registered credentials
        // allowCredentials: authenticators.map((authenticator) => ({
        //   id: authenticator.credentialId,
        //   transports: authenticator.transports,
        // })),
        userVerification: 'required',
      });

    return {
      passkey: {
        extraPublicKeyCredentialRequestOptionsJSON,
      },
    };
  }
  async verifyAuthenticateOptions(
    body?: ApiResponseBodyType,
  ): Promise<ApiResponseBodyType> {
    const {
      userId,
      // extraUserEmail,
      extraAuthenticationResponseJSON,
      extraPublicKeyCredentialRequestOptionsJSON,
    } = body?.passkey ?? {};

    if (
      !extraAuthenticationResponseJSON ||
      !extraPublicKeyCredentialRequestOptionsJSON?.challenge ||
      !userId
    ) {
      throw new BadRequestException(
        'extraAuthenticationResponseJSON, extraPublicKeyCredentialRequestOptionsJSON-challenge, userId is required',
      );
    }

    const passkey = await this?.db?.query.passkeysTable?.findFirst({
      where: {
        credentialId: extraAuthenticationResponseJSON?.id,
        userId,
      },
      columns: {
        id: true,
        credentialId: true,
        credentialPublicKey: true,
        counter: true,
        transports: true,
      },
    });

    if (
      !passkey?.credentialId ||
      !passkey?.credentialPublicKey ||
      !passkey?.transports
    ) {
      throw new BadRequestException(
        'passkey?.credentialId, passkey?.credentialPublicKey, passkey?.transports is required',
      );
    }

    const verification = await verifyAuthenticationResponse({
      response: extraAuthenticationResponseJSON,
      expectedChallenge: extraPublicKeyCredentialRequestOptionsJSON?.challenge,
      expectedOrigin: this.appOriginOne,
      expectedRPID: this.relyingPartyID,
      credential: {
        id: passkey?.credentialId,
        publicKey: this?.utilService?.decodeUnit8Array(
          passkey?.credentialPublicKey,
        ),
        counter: passkey?.counter ?? 0,
        transports: JSON.parse(passkey?.transports) as string[],
      },
      requireUserVerification: true,
    });

    if (!verification?.verified) {
      throw new BadRequestException('passkey verification failed');
    }

    await this?.db
      ?.update(passkeysTable)
      ?.set({
        counter: verification?.authenticationInfo?.newCounter,
        isBackedUp: verification?.authenticationInfo?.credentialBackedUp,
        lastUsedAt: new Date(),
      })
      ?.where(eq(passkeysTable?.id, passkey?.id));

    return {
      passkey: {
        id: passkey?.id,
      },
    };
  }
}
