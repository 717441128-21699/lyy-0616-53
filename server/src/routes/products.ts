import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly, storeOnly } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { category, status } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params: any[] = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  sql += ' ORDER BY id';

  const products = db.prepare(sql).all(...params);
  res.json(products);
});

router.get('/categories', authMiddleware, (req: Request, res: Response) => {
  const categories = db.prepare("SELECT DISTINCT category FROM products WHERE category IS NOT NULL AND category != '' ORDER BY category").all();
  res.json(categories.map((c: any) => c.category));
});

router.post('/', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { name, category, base_price, unit, description, max_discount_rate } = req.body;
  if (!name || !base_price) {
    return res.status(400).json({ error: '商品名称和基础价格必填' });
  }

  const result = db.prepare(`
    INSERT INTO products (name, category, base_price, unit, description, max_discount_rate)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, category || null, base_price, unit || null, description || null, max_discount_rate || 0.2);

  const productId = result.lastInsertRowid as number;
  const activeStores = db.prepare("SELECT id FROM stores WHERE status = 'active'").all() as Array<{id: number}>;
  
  const tx = db.transaction(() => {
    for (const s of activeStores) {
      db.prepare('INSERT OR IGNORE INTO store_products (store_id, product_id) VALUES (?, ?)').run(s.id, productId);
      db.prepare('INSERT OR IGNORE INTO inventory (store_id, product_id, quantity, warning_threshold) VALUES (?, ?, 0, 10)').run(s.id, productId);
    }
  });
  tx();

  res.json({ id: productId, message: '商品已创建并下发至所有门店' });
});

router.put('/:id', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const { name, category, base_price, unit, description, max_discount_rate, status } = req.body;

  db.prepare(`
    UPDATE products SET 
      name = COALESCE(?, name),
      category = COALESCE(?, category),
      base_price = COALESCE(?, base_price),
      unit = COALESCE(?, unit),
      description = COALESCE(?, description),
      max_discount_rate = COALESCE(?, max_discount_rate),
      status = COALESCE(?, status),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, category, base_price, unit, description, max_discount_rate, status, id);

  res.json({ message: '商品已更新，变更已同步至门店' });
});

router.delete('/:id', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  db.prepare("UPDATE products SET status = 'inactive' WHERE id = ?").run(id);
  res.json({ message: '商品已下架' });
});

router.get('/store/:storeId', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  
  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权访问其他门店商品' });
  }

  const products = db.prepare(`
    SELECT 
      p.*,
      sp.custom_price,
      sp.discount_active,
      i.quantity as stock_quantity,
      i.warning_threshold
    FROM products p
    INNER JOIN store_products sp ON p.id = sp.product_id
    LEFT JOIN inventory i ON p.id = i.product_id AND i.store_id = sp.store_id
    WHERE sp.store_id = ? AND p.status = 'active'
    ORDER BY p.category, p.id
  `).all(storeId);

  res.json(products);
});

router.put('/store/:storeId/product/:productId/price', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  const productId = parseInt(req.params.productId);
  
  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权修改其他门店价格' });
  }

  const { custom_price, discount_active } = req.body;
  const product = db.prepare('SELECT base_price, max_discount_rate FROM products WHERE id = ?').get(productId) as any;
  
  if (!product) {
    return res.status(404).json({ error: '商品不存在' });
  }

  if (custom_price != null) {
    const minPrice = product.base_price * (1 - product.max_discount_rate);
    if (custom_price < minPrice) {
      return res.status(400).json({ 
        error: `优惠价格不得低于基础价格的${(1 - product.max_discount_rate) * 100}%（最低￥${minPrice.toFixed(2)}）` 
      });
    }
    if (custom_price > product.base_price) {
      return res.status(400).json({ error: '优惠价格不得高于基础价格' });
    }
  }

  db.prepare(`
    UPDATE store_products SET 
      custom_price = COALESCE(?, custom_price),
      discount_active = COALESCE(?, discount_active)
    WHERE store_id = ? AND product_id = ?
  `).run(custom_price, discount_active ? 1 : 0, storeId, productId);

  res.json({ message: '价格设置已更新' });
});

export default router;
