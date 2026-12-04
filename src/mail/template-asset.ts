// src/mail/template-assets.ts

import { readFileSync } from 'node:fs';

export function traceMailTemplates() {
  const files = [
    new URL('./templates/layout.html', import.meta.url),
    new URL('./templates/partials/signature.html', import.meta.url),
    new URL(
      './templates/auth/email-registration/request-otp.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/email-registration/create-user.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/email-passwordless-login/request-otp.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/forgot-password/request-otp.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/forgot-password/update-password.html',
      import.meta.url,
    ),
  ];

  for (const file of files) {
    readFileSync(file);
  }
}
