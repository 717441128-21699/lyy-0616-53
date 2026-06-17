import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'multi-store-management-secret-key-2024';

export interface AuthPayload {
  id: number;
  username: string;
  role: 'hq' | 'store';
  store_id?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function generateToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: '认证令牌无效或已过期' });
  }
}

export function hqOnly(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'hq') {
    return res.status(403).json({ error: '需要总部管理员权限' });
  }
  next();
}

export function storeOnly(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'store') {
    return res.status(403).json({ error: '需要门店管理员权限' });
  }
  next();
}
