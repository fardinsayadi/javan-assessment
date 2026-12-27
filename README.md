# سامانه تخصصی ارزیابی آمادگی جسمانی

معماری پروژه: React + Vite، API مبتنی بر Express، پایگاه داده MySQL و نشست امن مبتنی بر JWT داخل کوکی `HttpOnly`. رمزها توسط scrypt هش می‌شوند و درخواست‌های تغییردهنده با CSRF محافظت شده‌اند.

## راه‌اندازی

پیش‌نیازها: Node.js و MySQL 8 یا بالاتر.

```bash
npm.cmd install
copy .env.example .env
```

مقادیر `MYSQL_HOST`، `MYSQL_USER`، `MYSQL_PASSWORD` و `JWT_SECRET` را در `.env` تنظیم کنید. مقدار `JWT_SECRET` باید تصادفی و حداقل ۳۲ نویسه باشد. برنامه دیتابیس `fitness_readiness` و جدول‌ها را در اولین اجرا خودکار می‌سازد. سپس اولین سرمربی را بسازید:

```bash
npm.cmd run db:create-coach -- admin "A-strong-password-12+" "سرمربی باشگاه" head_coach
```

نام کاربری فقط می‌تواند از حروف انگلیسی کوچک، عدد، نقطه، خط تیره و زیرخط تشکیل شود. رمز حساب باید حداقل ۱۲ نویسه باشد.

API و رابط را در دو ترمینال اجرا کنید:

```bash
npm.cmd run server
npm.cmd run dev
```

رابط توسعه در `http://localhost:3000` و API در `http://localhost:8080` در دسترس است. پس از build، اجرای `server:prod` هر دو را از پورت تنظیم‌شده در `.env` ارائه می‌کند.

## انتشار

```bash
npm.cmd run lint
npm.cmd run build
npm.cmd run server:prod
```

Express فایل‌های `dist` و API را از یک دامنه ارائه می‌کند. در Production در صورت پشتیبانی میزبان مقدار `DATABASE_SSL=true` و یک `JWT_SECRET` تصادفی حداقل ۳۲ نویسه‌ای را در Secret Manager تنظیم کنید.

برای انتشار پشت HTTPS این مقادیر را نیز تنظیم کنید:

```env
NODE_ENV="production"
COOKIE_SECURE="true"
APP_ORIGIN="https://your-private-domain.example"
TRUST_PROXY="true"
```

`TRUST_PROXY=true` فقط زمانی لازم است که برنامه پشت reverse proxy معتبر مانند Nginx یا پنل سرویس میزبانی اجرا شود. روی رایانه باشگاه و HTTP محلی، `COOKIE_SECURE=false` و `TRUST_PROXY=false` باقی بمانند.

برای انتقال سورس به شخص دیگر، فایل `.env`، نسخه پشتیبان دیتابیس و پوشه‌های خروجی را ارسال نکنید. راهنمای کامل در [TRANSFER_CHECKLIST_FA.md](./TRANSFER_CHECKLIST_FA.md) قرار دارد.

بعد از ورود سرمربی، دکمه «مربیان» برای ساخت حساب مربی، تعیین نقش و فعال/غیرفعال‌کردن حساب‌ها در دسترس است. هر مربی نیز از دکمه «تغییر رمز» می‌تواند رمز خودش را عوض کند.

## مسیرهای API

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `GET /api/coaches` (فقط سرمربی)
- `POST /api/coaches` (فقط سرمربی)
- `PATCH /api/coaches/:id` (فقط سرمربی)
- `GET /api/athletes`
- `PUT /api/athletes/:id`
- `POST /api/athletes/sync`
- `DELETE /api/athletes/:id` (فقط سرمربی)
- `GET /api/health`
