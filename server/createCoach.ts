import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { getPool, initializeDatabase } from './db';
import { hashPassword } from './security';

async function main() {
  const [usernameArg, password, displayNameArg, roleArg = 'coach'] = process.argv.slice(2);
  const username = usernameArg?.trim().toLowerCase();
  const displayName = displayNameArg?.trim();

  if (!username || !/^[a-z0-9._-]{3,80}$/.test(username) || !password || !displayName || !['coach', 'head_coach'].includes(roleArg)) {
    console.error('راهنمای استفاده:');
    console.error('npm run db:create-coach -- <username> <password> "نام نمایشی" [coach|head_coach]');
    console.error('مثال:');
    console.error('npm run db:create-coach -- admin "AdminPass123456!" "سرمربی سامانه" head_coach');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('خطا: رمز عبور باید حداقل ۱۲ نویسه باشد.');
    process.exit(1);
  }

  console.log('در حال اتصال به دیتابیس و بررسی ساختار جدول‌ها...');
  await initializeDatabase();
  const pool = await getPool();

  await pool.query(
    `INSERT INTO coaches (id, username, display_name, password_hash, role, is_active)
     VALUES (?, ?, ?, ?, ?, TRUE)
     ON DUPLICATE KEY UPDATE
       display_name = VALUES(display_name),
       password_hash = VALUES(password_hash),
       role = VALUES(role),
       is_active = TRUE,
       updated_at = CURRENT_TIMESTAMP`,
    [randomUUID(), username, displayName, hashPassword(password), roleArg]
  );

  console.log(`حساب کاربری مربی با نام کاربری '${username}' و نقش '${roleArg}' با موفقیت ساخته یا به‌روزرسانی شد.`);
  await pool.end();
  process.exit(0);
}

main().catch(err => {
  console.error('خطا در ایجاد مربی:', err?.message || err);
  process.exit(1);
});
