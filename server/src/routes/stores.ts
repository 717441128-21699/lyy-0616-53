import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.post('/apply', (req: Request, res: Response) => {
  const { name, address, business_hours, manager_name, manager_phone, region, apply_reason, username, password } = req.body;
  
  if (!name || !address || !manager_name || !manager_phone || !username || !password) {
    return res.status(400).json({ error: '必填项不能为空' });
  }

  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existingUser) {
    return res.status(400).json({ error: '用户名已存在' });
  }

  const tx = db.transaction(() => {
    const storeResult = db.prepare(`
      INSERT INTO stores (name, address, business_hours, manager_name, manager_phone, region, status, apply_reason)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(name, address, business_hours, manager_name, manager_phone, region, apply_reason);

    const hashedPassword = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (username, password, role, store_id) VALUES (?, ?, ?, ?)')
      .run(username, hashedPassword, 'store', storeResult.lastInsertRowid);
  });
  tx();

  res.json({ message: '加盟申请已提交，请等待总部审核' });
});

router.get('/', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { status, region } = req.query;
  let sql = 'SELECT * FROM stores WHERE 1=1';
  const params: any[] = [];
  
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (region) {
    sql += ' AND region = ?';
    params.push(region);
  }
  sql += ' ORDER BY created_at DESC';
  
  const stores = db.prepare(sql).all(...params);
  res.json(stores);
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const store = db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  if (!store) {
    return res.status(404).json({ error: '门店不存在' });
  }
  if (req.user?.role === 'store' && req.user.store_id !== id) {
    return res.status(403).json({ error: '无权访问该门店信息' });
  }
  res.json(store);
});

router.put('/:id/approve', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const store = db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  if (!store) {
    return res.status(404).json({ error: '门店不存在' });
  }
  if (store.status !== 'pending') {
    return res.status(400).json({ error: '该申请状态不可审核' });
  }

  db.prepare("UPDATE stores SET status = 'active', approved_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
  
  const productIds = db.prepare('SELECT id FROM products WHERE status = ?').all('active') as Array<{id: number}>;
  const tx = db.transaction(() => {
    for (const p of productIds) {
      db.prepare('INSERT OR IGNORE INTO store_products (store_id, product_id) VALUES (?, ?)').run(id, p.id);
      db.prepare('INSERT OR IGNORE INTO inventory (store_id, product_id, quantity, warning_threshold) VALUES (?, ?, 0, 10)').run(id, p.id);
    }
  });
  tx();

  res.json({ message: '门店已审核通过' });
});

router.put('/:id/reject', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const { reason } = req.body;
  const store = db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  if (!store) {
    return res.status(404).json({ error: '门店不存在' });
  }
  if (store.status !== 'pending') {
    return res.status(400).json({ error: '该申请状态不可审核' });
  }
  db.prepare("UPDATE stores SET status = 'rejected' WHERE id = ?").run(id);
  res.json({ message: '加盟申请已拒绝' });
});

router.put('/:id', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const { name, address, business_hours, manager_name, manager_phone, region } = req.body;
  
  db.prepare(`
    UPDATE stores SET 
      name = COALESCE(?, name),
      address = COALESCE(?, address),
      business_hours = COALESCE(?, business_hours),
      manager_name = COALESCE(?, manager_name),
      manager_phone = COALESCE(?, manager_phone),
      region = COALESCE(?, region)
    WHERE id = ?
  `).run(name, address, business_hours, manager_name, manager_phone, region, id);

  res.json({ message: '门店信息已更新' });
});

router.put('/:id/close', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  db.prepare("UPDATE stores SET status = 'closed' WHERE id = ?").run(id);
  res.json({ message: '门店已关闭' });
});

router.get('/options/regions', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const regions = db.prepare("SELECT DISTINCT region FROM stores WHERE region IS NOT NULL AND region != '' ORDER BY region").all();
  res.json(regions.map((r: any) => r.region));
});

export default router;
