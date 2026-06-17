import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { store_id, product_id, low_stock } = req.query;
  let sql = `
    SELECT i.*, p.name as product_name, p.category, p.unit, s.name as store_name
    FROM inventory i
    INNER JOIN products p ON i.product_id = p.id
    INNER JOIN stores s ON i.store_id = s.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (req.user?.role === 'store') {
    sql += ' AND i.store_id = ?';
    params.push(req.user.store_id);
  } else if (store_id) {
    sql += ' AND i.store_id = ?';
    params.push(store_id);
  }

  if (product_id) {
    sql += ' AND i.product_id = ?';
    params.push(product_id);
  }

  if (low_stock === 'true') {
    sql += ' AND i.quantity <= i.warning_threshold';
  }

  sql += ' ORDER BY i.quantity ASC';
  const inventory = db.prepare(sql).all(...params);
  res.json(inventory);
});

router.get('/store/:storeId', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  
  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权访问其他门店库存' });
  }

  const { low_stock } = req.query;
  let sql = `
    SELECT i.*, p.name as product_name, p.category, p.unit, p.base_price
    FROM inventory i
    INNER JOIN products p ON i.product_id = p.id
    WHERE i.store_id = ?
  `;
  const params: any[] = [storeId];

  if (low_stock === 'true') {
    sql += ' AND i.quantity <= i.warning_threshold';
  }

  sql += ' ORDER BY i.quantity ASC';
  const inventory = db.prepare(sql).all(...params);
  res.json(inventory);
});

router.put('/store/:storeId/product/:productId', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  const productId = parseInt(req.params.productId);
  
  if (req.user?.role !== 'hq') {
    return res.status(403).json({ error: '仅总部可直接调整库存' });
  }

  const { quantity, warning_threshold } = req.body;
  
  db.prepare(`
    UPDATE inventory SET 
      quantity = COALESCE(?, quantity),
      warning_threshold = COALESCE(?, warning_threshold),
      updated_at = CURRENT_TIMESTAMP
    WHERE store_id = ? AND product_id = ?
  `).run(quantity, warning_threshold, storeId, productId);

  res.json({ message: '库存已更新' });
});

router.get('/store/:storeId/low-stock', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  
  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权访问其他门店库存' });
  }

  const lowStock = db.prepare(`
    SELECT i.*, p.name as product_name, p.category, p.unit
    FROM inventory i
    INNER JOIN products p ON i.product_id = p.id
    WHERE i.store_id = ? AND i.quantity <= i.warning_threshold
    ORDER BY (i.warning_threshold - i.quantity) DESC
  `).all(storeId);

  res.json(lowStock);
});

export default router;
