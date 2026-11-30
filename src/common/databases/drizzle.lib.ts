import { sql } from 'drizzle-orm';
import { DatabaseType } from './drizzle.database.js';

export async function waitForDatabase(
  db: DatabaseType,
  maxAttempts = 7,
): Promise<void> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await db.execute(sql`SELECT 1`);

      console.log('[Database] Neon connection established');
      return;
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) {
        break;
      }

      const delay = Math.min(1000 * 2 ** (attempt - 1), 10_000);

      console.warn(
        `[Database] Connection attempt ${attempt}/${maxAttempts} failed. Retrying in ${delay}ms`,
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error('Unable to establish a database connection after retries', {
    cause: lastError,
  });
}
