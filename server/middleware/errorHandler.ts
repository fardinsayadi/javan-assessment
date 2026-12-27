import { NextFunction, Request, Response } from 'express';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasMysqlCode(error: unknown, code: string): boolean {
  return isRecord(error) && error.code === code;
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error('[SERVER_ERROR]', error);
  res.status(500).json({ message: 'خطای داخلی سرور رخ داد. لطفاً لاگ‌های سرور را بررسی کنید.' });
}
