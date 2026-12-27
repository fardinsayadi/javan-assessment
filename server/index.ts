import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getPool, initializeDatabase } from './db';
import { corsMiddleware, csrfMiddleware, getJwtSecret, securityHeaders } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import coachesRoutes from './routes/coaches';
import athletesRoutes from './routes/athletes';
import assessmentsRoutes from './routes/assessments';
import yBalanceRoutes from './routes/yBalance';
import rehabRoutes from './routes/rehab';

// Fail fast if JWT_SECRET is missing or too short
getJwtSecret();

const app = express();
const port = Number(process.env.PORT || 8080);

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
app.use(express.json({ limit: process.env.JSON_LIMIT || '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Global Security, CORS & CSRF Middlewares
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(csrfMiddleware);

// Health Check API
app.get('/api/health', async (_req, res) => {
  try {
    await (await getPool()).query('SELECT 1');
    res.json({ ok: true, status: 'healthy', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error: any) {
    res.status(503).json({ ok: false, status: 'unhealthy', error: error?.message || 'Database error' });
  }
});

// Modular API Routes
app.use('/api/auth', authRoutes);
app.use('/api/coaches', coachesRoutes);
app.use('/api/athletes', athletesRoutes);
app.use('/api/health-assessments', assessmentsRoutes);
app.use('/api/y-balance', yBalanceRoutes);
app.use('/api/rehab', rehabRoutes);

// Explicit 404 handler for unmatched API routes
app.all('/api/*', (_req, res) => {
  res.status(404).json({ message: 'مسیر API مورد نظر یافت نشد.' });
});

// Static Assets & Single Page Application Serving
const distDir = path.resolve(process.cwd(), 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

app.use('/assets', express.static(path.join(distDir, 'assets'), { maxAge: '1y', immutable: true }));
app.use(
  express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js') || filePath.endsWith('manifest.json')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  })
);

app.get('*', (_req, res) => {
  if (fs.existsSync(indexHtmlPath)) {
    res.sendFile(indexHtmlPath);
  } else {
    res.status(503).send(`
      <!DOCTYPE html>
      <html lang="fa" dir="rtl">
        <head>
          <meta charset="utf-8">
          <title>سامانه تخصصی ارزیابی آمادگی جسمانی</title>
          <style>
            body { font-family: Tahoma, sans-serif; text-align: center; padding: 60px 20px; background: #0f172a; color: #f8fafc; }
            .card { max-width: 540px; margin: 0 auto; background: #1e293b; border-radius: 16px; padding: 32px; border: 1px solid #334155; }
            h1 { color: #f59e0b; font-size: 22px; margin-bottom: 12px; }
            p { font-size: 14px; line-height: 1.8; color: #94a3b8; }
            code { background: #1e40af; color: white; padding: 3px 8px; border-radius: 6px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>سامانه در حال آماده‌سازی است</h1>
            <p>سرور فعال است اما فایل‌های فرانت‌اند هنوز ساخته نشده‌اند.</p>
            <p>لطفاً در ترمینال یا هاست دستور <code>npm run build</code> را اجرا کنید.</p>
          </div>
        </body>
      </html>
    `);
  }
});

// Centralized Error Handler
app.use(errorHandler);

// Start Server and Initialize DB
let server: ReturnType<typeof app.listen> | null = null;

initializeDatabase()
  .then(() => {
    server = app.listen(port, '0.0.0.0', () => {
      console.log(`[BOX_JAVAN] سرور سامانه آمادگی جسمانی با موفقیت روی پورت ${port} راه‌اندازی شد.`);
    });
  })
  .catch(error => {
    console.error('راه‌اندازی پایگاه‌داده MySQL ناموفق بود:', error);
    process.exit(1);
  });

// Graceful Shutdown Handlers for PM2 / Passenger / Docker
const gracefulShutdown = (signal: string) => {
  console.log(`سیگنال ${signal} دریافت شد. در حال خاتمه دادن ایمن به پروسه سرور...`);
  if (server) {
    server.close(async () => {
      try {
        const pool = await getPool();
        await pool.end();
        console.log('اتصال دیتابیس بسته شد.');
      } catch {
        // ignore
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
