import { readFileSync } from 'node:fs';

export function traceMailTemplates() {
  // nestjs-cli already builds and copies them
  // traceMailTemplates() helps Vercel recognize and include the templates in the deployed function.
  // The build command puts the files in the expected directory,
  // but Vercel's deployment process can exclude files it doesn't detect as dependencies.
  // When you restored traceMailTemplates(), Vercel could detect those files and include them.
  // readFileSync - This creates a static file reference that Vercel's file-tracing process can detect.

  const files = [
    // layouts
    new URL('./templates/layout.html', import.meta.url),
    new URL('./templates/partials/signature.html', import.meta.url),

    // email-registration
    new URL(
      './templates/auth/email-registration/request-otp.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/email-registration/create-user.html',
      import.meta.url,
    ),

    // email-passkey-registration
    new URL(
      './templates/auth/email-passkey-registration/request-otp.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/email-passkey-registration/create-user.html',
      import.meta.url,
    ),
    new URL(
      './templates/auth/email-passkey-registration/create-passkey.html',
      import.meta.url,
    ),

    // email-passwordless-login
    new URL(
      './templates/auth/email-passwordless-login/request-otp.html',
      import.meta.url,
    ),

    // forgot-password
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

  // Mail Factory Debug
  /*
    const templateDir = join(import.meta.dirname, 'mail/templates');

    console.log({
      dirname: import.meta.dirname,
      templateDir,
      exists: existsSync(templateDir),
      files: existsSync(templateDir)
        ? readdirSync(templateDir, { recursive: true })
        : [],
    });

    console.log('VAR TASK CONTENTS:', readdirSync('/var/task'));
    console.log('VAR TASK SRC CONTENTS:', readdirSync('/var/task/src'));
    console.log(
      'VAR TASK SRC CONTENTS:',
      readdirSync('/var/task/src/mail'),
    );
    console.log(
      'VAR TASK SRC CONTENTS:',
      readdirSync('/var/task/src/mail/templates'),
    );
  */
}
