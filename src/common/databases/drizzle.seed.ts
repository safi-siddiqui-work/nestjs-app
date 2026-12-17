import 'dotenv/config';
// import { eq } from 'drizzle-orm';
// import { drizzle } from 'drizzle-orm/node-postgres';
// import {
//   challengesTable,
//   DatabaseType,
//   passkeysTable,
//   sessionsTable,
//   usersTable,
// } from './drizzle.database.js';

async function main() {
  // const db = drizzle(process.env.DATABASE_NEON_URL!) as DatabaseType;

  console.log('Seeding Started');

  // // Delete user and its refrences
  // const email = 'safisiddiqui.work@gmail.com';

  // // user find
  // const user = await db
  //   ?.select({ id: usersTable?.id })
  //   ?.from(usersTable)
  //   ?.where(eq(usersTable?.email, email));

  // const userId = user?.at(0)?.id;

  // if (userId) {
  //   // delete sessions
  //   await db?.delete(sessionsTable)?.where(eq(sessionsTable?.userId, userId));

  //   // delete passkeys
  //   await db?.delete(passkeysTable)?.where(eq(passkeysTable?.userId, userId));

  //   // delete challenges
  //   await db
  //     ?.delete(challengesTable)
  //     ?.where(eq(challengesTable?.userId, userId));

  //   // delete user
  //   await db?.delete(usersTable)?.where(eq(usersTable?.id, userId));
  // }

  console.log('Seeding database...');
  // Generates 10 deterministic records per table by default
  // await seed(db, schema, { count: 20 }).refine((f) => ({
  //   users: {
  //     columns: {
  //       email: f.email(),
  //       name: f.fullName(),
  //     },
  //     with: {
  //       posts: 3, // Generates 3 related posts per user
  //     },
  //   },
  // }));

  console.log('Seeding complete!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
