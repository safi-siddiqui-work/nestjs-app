import { Injectable } from '@nestjs/common';
import {
  addDays,
  addMinutes,
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  differenceInSeconds,
} from 'date-fns';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';

@Injectable()
export class UtilService {
  generateOtp(numLength: number = 8): string {
    return randomInt(0, Math.pow(10, numLength))
      .toString()
      .padStart(numLength, '0');
  }

  generateUuid(): string {
    return randomUUID();
  }

  generateRandomBytesString(
    bytes: number = 32,
    encoding: BufferEncoding = 'base64url',
  ): string {
    // generates a 43-character, URL-safe token with 256 bits of entropy
    // URL-safe encoding: base64url uses - and _ instead of + and / and drops = padding, so it can sit directly in URLs or query strings.
    return randomBytes(bytes).toString(encoding); // base64url
  }

  generateBuffer(
    text: string = '',
    encoding: BufferEncoding = 'base64url',
  ): Buffer<ArrayBuffer> {
    //  decodes a Base64URL-encoded string into raw binary bytes (Buffer) in Node.js, commonly used to convert a WebAuthn user.id into the Uint8Array / BufferSource format required by the WebAuthn API.
    return Buffer.from(text, encoding); // base64url
  }

  encodeUnit8Array(array: Uint8Array): string {
    return Buffer.from(array)?.toString('base64url');
  }

  decodeUnit8Array(text: string): Uint8Array<ArrayBuffer> {
    return new Uint8Array(Buffer?.from(text, 'base64url'));
  }

  addMinutes(minutes: number = 0, date: Date = new Date()): Date {
    return addMinutes(date, minutes);
  }

  addDays(days: number = 0, date: Date = new Date()): Date {
    return addDays(date, days);
  }

  differenceVerbose(
    later: Date = new Date(),
    earlier: Date = new Date(),
  ): string {
    const d = differenceInDays(later, earlier);
    if (d > 1) {
      return `${d} days`;
    }
    const h = differenceInHours(later, earlier);
    if (h > 1) {
      return `${h} hours`;
    }
    const m = differenceInMinutes(later, earlier);
    if (m > 1) {
      return `${m} minutes`;
    }
    const s = differenceInSeconds(later, earlier);
    if (s > 1) {
      return `${s} seconds`;
    }
    return 'some time';
  }
}
