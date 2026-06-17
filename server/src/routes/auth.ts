import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { generateToken, authMiddleware, AuthPayload } from '../middleware/auth';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const payload: AuthPayload = {
    id: user.id,
    username: user.username,
    role: user.role,
    store_id: user.store_id
  };

  let storeInfo = null;
  if (user.store_id) {
    storeInfo = db.prepare('SELECT id, name, address, status, region FROM stores WHERE id = ?').get(user.store_id);
  }

  res.json({
    token: generateToken(payload),
    user: payload,
    store: storeInfo
  });
});

router.get('/me', authMiddleware, (req: Request, res: Response) => {
  let storeInfo = null;
  if (req.user?.store_id) {
    storeInfo = db.prepare('SELECT id, name, address, status, region FROM stores WHERE id = ?').get(req.user.store_id);
  }
  res.json({
    user: req.user,
    store: storeInfo
  });
});

export default router;
