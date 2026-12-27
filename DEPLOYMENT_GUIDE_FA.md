# راهنمای جامع استقرار و دپلوی سامانه ارزیابی آمادگی جسمانی (Box Javan)

این مستند راهنمای کامل استقرار نسخه بهینه‌سازی شده و بازنویسی‌شده سامانه در انواع هاست‌ها و سرورها است.

---

## ۱. فهرست بازنویسی‌ها و اصلاحات انجام‌شده توسط مهندس فول‌استک

1. **حذف وابستگی به `tsx` در محیط پروداکشن**:
   - قبلاً سرور با `tsx` در پروداکشن اجرا می‌شد که در نود ۲۴ با خطای حافظه `uv_os_get_passwd ENOMEM` متوقف می‌شد و روی هاست‌هایی که پکیج‌های توسعه را نصب نمی‌کنند اجرا نمی‌شد.
   - اکنون خط تولید بیلد یکپارچه شده و سرور با `esbuild` به یک فایل مستقل و سبک جاوااسکریپت پروداکشن (`dist/server.cjs`) کامپایل می‌شود.
   - اسکریپت‌های مدیریت مربیان (`createCoach` و `renameCoach`) نیز کامپایل شده و بدون نیاز به TypeScript مستقیماً با نود اجرا می‌شوند.

2. **حل مشکل دسترسی دیتابیس در هاست‌های اشتراکی (cPanel / DirectAdmin)**:
   - در نسخه قبل، سرور سعی می‌کرد با اتصال بدون دیتابیس دستور `CREATE DATABASE` اجرا کند که در ۹۹٪ هاست‌های اشتراکی به دلیل محدودیت دسترسی با خطای `Access Denied` متوقف می‌شد.
   - اکنون سرور ابتدا مستقیماً به دیتابیس تخصیص‌یافته وصل می‌شود و نیازی به دسترسی سطح Root یا دسترسی ساخت دیتابیس ندارد.
   - مکانیسم Retry (تلاش مجدد خودکار تا ۵ بار با وقفه) اضافه شده تا در زمان ری‌استارت دیتابیس، سرور کرش نکند.
   - اسکیمای دیتابیس به صورت داخلی در کد تعبیه شده و حتی در صورت نبود فایل فیزیکی `schema.sql`، ساخت خودکار جدول‌ها انجام می‌شود.

3. **سازگاری کامل با MariaDB و MySQL (رفع خطای CAST AS JSON)**:
   - دستور `CAST(? AS JSON)` که در نسخه‌های رایج MariaDB با خطای گرامری مواجه می‌شد، حذف و با مقداردهی استاندارد پارامترهای پایگاه‌داده جایگزین شد.

4. **همگام‌سازی تراکنشی (Atomic Transactional Sync)**:
   - ذخیره دسته‌جمعی ورزشکاران درون تراکنش پایگاه داده (`beginTransaction` / `commit` / `rollback`) قرار گرفت تا از ناقص ماندن اطلاعات هنگام قطعی اینترنت یا خطای لحظه‌ای جلوگیری شود.

5. **بهینه‌سازی CORS و CSRF و پشتیبانی از احراز هویت دوگانه**:
   - قابلیت پشتیبانی از چند دامنه همزمان در `APP_ORIGIN` (با کاما).
   - پشتیبانی از توکن در هدر `Authorization: Bearer <token>` در کنار سشن کوکی.
   - ارسال `csrfToken` در پاسخ JSON لاگین و سشن جهت جلوگیری از مسدودسازی کوکی در مرورگرهای سخت‌گیر (مانند سافاری iOS).
   - تصحیح `SameSite=Lax` برای جلوگیری از پرش لاگین هنگام کلیک روی لینک سامانه از پیام‌رسان‌ها.

6. **مدیریت خطاهای ۴۰۴ در مسیرهای API و محافظت از SPA**:
   - مسیرهای نامعتبر `/api/*` اکنون خطای استاندارد 404 با پاسخ JSON برمی‌گردانند و دیگر فایل HTML ارسال نمی‌شود.
   - در صورت عدم بیلد بودن پروژه، صفحه راهنمای مناسب به جای خطای نامفهوم نمایش داده می‌شود.

7. **بهینه‌سازی حجم بسته‌های فرانت‌اند (Chunk Splitting)**:
   - کتابخانه‌های سنگین `exceljs` و `jspdf / html2canvas` از بسته اصلی جدا شده و تنها در صورت نیاز کاربر بارگذاری می‌شوند (کاهش چشمگیر زمان لود اولیه).

8. **نقطه ورودهای استاندارد هاست (`server.js` و `app.js`)**:
   - فایل‌های ورودی استاندارد برای کنترل‌پنل‌های هاستینگ (مانند Phusion Passenger در cPanel) اضافه شد.

---

## ۲. روش اول: استقرار روی هاست اشتراکی cPanel با ابزار Setup Node.js App

این روش رایج‌ترین و اقتصادی‌ترین روش برای وب‌سایت‌های ایرانی است:

### مرحله ۱: ساخت دیتابیس در cPanel
1. وارد cPanel شوید و به بخش **MySQL Database Wizard** بروید.
2. یک دیتابیس جدید بسازید (مثال: `myuser_fitness`).
3. یک کاربر جدید با رمز عبور قوی بسازید (مثال: `myuser_fituser`).
4. کاربر را به دیتابیس متصل کرده و تیک گزینه **ALL PRIVILEGES** را بزنید و ذخیره کنید.

### مرحله ۲: آپلود سورس برنامه
1. در کامپیوتر خود دستور زیر را اجرا کنید تا بسته پروداکشن بیلد شود:
   ```bash
   npm run build
   ```
2. فایل‌های پروژه (شامل پوشه‌های `dist`, `public`, `server` و فایل‌های `server.js`, `package.json`, `package-lock.json`, `.htaccess`) را فشرده (ZIP) کرده و در روت دامنه یا ساب‌دامین خود در File Manager آپلود و Extract کنید. (نیازی به آپلود `node_modules` نیست).

### مرحله ۳: ساخت برنامه نود در cPanel
1. در cPanel به بخش **Setup Node.js App** بروید.
2. روی دکمه **Create Application** کلیک کنید:
   - **Node.js version**: نسخه 18 یا 20 یا 22 را انتخاب کنید.
   - **Application mode**: گزینه **Production** را انتخاب کنید.
   - **Application root**: مسیر پوشه‌ای که فایل‌ها را آپلود کرده‌اید (مثال: `fitness` یا `public_html`).
   - **Application startup file**: مقدار `server.js` را وارد کنید.
3. روی دکمه **Create** کلیک کنید.
4. روی دکمه **Run NPM Install** کلیک کنید تا پکیج‌های پروژه نصب شوند.

### مرحله ۴: تنظیم متغیرهای محیطی (`.env`)
در فایل منیجر cPanel، یک فایل با نام `.env` در مسیر روت برنامه بسازید یا ویرایش کنید:
```env
MYSQL_HOST="localhost"
MYSQL_PORT="3306"
MYSQL_USER="myuser_fituser"
MYSQL_PASSWORD="رمز_عبوری_که_در_مرحله_اول_ساختید"
MYSQL_DATABASE="myuser_fitness"
DATABASE_SSL="false"

JWT_SECRET="یک_رشته_تصادفی_بسیار_طولانی_حداقل_۳۲_کاراکتر_مانند_b8f419c8f0017e4d8e52a441306d15be"
PORT="8080"
APP_ORIGIN="https://yourdomain.com,https://www.yourdomain.com"
VITE_API_URL=""
NODE_ENV="production"
COOKIE_SECURE="true"
TRUST_PROXY="true"
```

### مرحله ۵: ساخت حساب کاربری سرمربی (Head Coach)
در صفحه Setup Node.js App در cPanel، دستور ورود به محیط ترمینال مجازی نود را کپی کنید (در بالای صفحه مشخص شده است) و در Terminal هاست اجرا نمایید، سپس دستور زیر را بزنید:
```bash
npm run db:create-coach -- admin "Password@123456" "مدیر و سرمربی سامانه" head_coach
```

### مرحله ۶: ری‌استارت برنامه
در صفحه Setup Node.js App، دکمه **Restart** را بزنید. برنامه با موفقیت آنلاین است!

---

## ۳. روش دوم: استقرار روی سرور مجازی (Linux VPS / Ubuntu) با PM2 و Nginx

این روش بهترین کارایی، سرعت و کنترل کامل را ارائه می‌دهد:

### مرحله ۱: نصب نیازمندی‌ها روی سرور
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx mysql-server

# نصب نودجی‌اس نسخه 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### مرحله ۲: دریافت و بیلد پروژه
```bash
cd /var/www
git clone <آدرس_مخزن_شما> fitness-app
cd fitness-app

# کپی متغیرهای محیطی و تنظیم آن‌ها
cp .env.example .env
nano .env

# نصب پکیج‌ها و بیلد
npm ci
npm run build
```

### مرحله ۳: ساخت کاربر اولیه سرمربی
```bash
npm run db:create-coach -- admin "StrongPassword123!" "سرمربی ارشد" head_coach
```

### مرحله ۴: اجرای برنامه با PM2
```bash
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup
```

### مرحله ۵: پیکربندی Nginx و SSL رایگان (Certbot)
یک فایل پیکربندی برای سایت در Nginx بسازید:
```bash
sudo nano /etc/nginx/sites-available/fitness
```
محتوای زیر را قرار دهید:
```nginx
server {
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        client_max_body_size 15M;
    }
}
```
فعال‌سازی و دریافت گواهی SSL:
```bash
sudo ln -s /etc/nginx/sites-available/fitness /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# نصب SSL رایگان Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## ۴. روش سوم: استقرار با Docker و Docker Compose

اگر سرور شما داکر دارد یا از ارائه‌دهندگان ابری داکرمحور (مثل لیارا، پورتینر، کولایفای) استفاده می‌کنید:

1. فایل `.env` را با مقادیر مورد نظر تنظیم کنید:
   ```bash
   cp .env.example .env
   ```
2. پشته داکر را اجرا کنید:
   ```bash
   docker compose up -d --build
   ```
3. ساخت اکانت مربی درون کانتینر:
   ```bash
   docker compose exec app npm run db:create-coach -- admin "StrongAdminPass123" "سرمربی سامانه" head_coach
   ```

---

## ۵. چک‌لیست امنیت و نگهداری پس از استقرار

- [ ] متغیر `JWT_SECRET` یک رشته کاملاً تصادفی و غیرقابل حدس با حداقل ۳۲ نویسه باشد.
- [ ] متغیر `COOKIE_SECURE="true"` در دامنه‌های دارای HTTPS تنظیم شده باشد.
- [ ] رمز کاربر MySQL اختصاصی و قوی باشد و از کاربر روت برای اتصال مداوم وب‌سایت استفاده نشود.
- [ ] فایل `.env` هرگز در دسترس عموم و در روت دانلود مستقیم قرار نگیرد (در آپاچی توسط `.htaccess` محافظت شده است).
- [ ] سلامت وب‌سایت از طریق مسیر `https://yourdomain.com/api/health` قابل پایش است.
