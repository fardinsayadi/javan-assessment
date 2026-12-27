import 'dotenv/config';
import { getPool, initializeDatabase } from './db';

async function main() {
  const [currentUsernameArg, newUsernameArg] = process.argv.slice(2);
  const currentUsername = currentUsernameArg?.trim().toLowerCase();
  const newUsername = newUsernameArg?.trim().toLowerCase();

  if (!currentUsername || !newUsername || !/^[a-z0-9._-]{3,80}$/.test(newUsername)) {
    console.error('راهنمای استفاده:');
    console.error('npm run db:rename-coach -- <نام-کاربری-فعلی> <نام-کاربری-جدید>');
    process.exit(1);
  }

  await initializeDatabase();
  const pool = await getPool();
  const [result] = await pool.query<{ affectedRows: number }>(
    'UPDATE coaches SET username = ?, updated_at = CURRENT_TIMESTAMP WHERE username = ?',
    [newUsername, currentUsername]
  );

  if (result.affectedRows !== 1) {
    console.error(`مربی با نام کاربری '${currentUsername}' یافت نشد.`);
    await pool.end();
    process.exit(1);
  }

  console.log(`نام کاربری مربی با موفقیت از '${currentUsername}' به '${newUsername}' تغییر یافت.`);
  await pool.end();
  process.exit(0);
}

main().catch(err => {
  console.error('خطا در تغییر نام کاربری:', err?.message || err);
  process.exit(1);
});
