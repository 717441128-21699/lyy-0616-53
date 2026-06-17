import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { store_id, start_date, end_date, status, page = 1, page_size = 20 } = req.query;
  
  let sql = `
    SELECT o.*, s.name as store_name 
    FROM orders o 
    LEFT JOIN stores s ON o.store_id = s.id 
    WHERE 1=1
  `;
  const countSql = 'SELECT COUNT(*) as total FROM orders o WHERE 1=1';
  const params: any[] = [];
  const countParams: any[] = [];

  if (req.user?.role === 'store') {
    sql += ' AND o.store_id = ?';
    params.push(req.user.store_id);
    countParams.push(req.user.store_id);
  } else if (store_id) {
    sql += ' AND o.store_id = ?';
    params.push(store_id);
    countParams.push(store_id);
  }

  if (start_date) {
    sql += ' AND o.created_at >= ?';
    params.push(start_date);
    countParams.push(start_date);
  }
  if (end_date) {
    sql += ' AND o.created_at <= ?';
    params.push(end_date + ' 23:59:59');
    countParams.push(end_date + ' 23:59:59');
  }
  if (status) {
    sql += ' AND o.status = ?';
    params.push(status);
    countParams.push(status);
  }

  const { total } = db.prepare(countSql).get(...countParams) as { total: number };
  
  sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(page_size as string), (parseInt(page as string) - 1) * parseInt(page_size as string));
  
  const orders = db.prepare(sql).all(...params);

  res.json({
    data: orders,
    pagination: {
      page: parseInt(page as string),
      page_size: parseInt(page_size as string),
      total
    }
  });
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const order = db.prepare('SELECT o.*, s.name as store_name FROM orders o LEFT JOIN stores s ON o.store_id = s.id WHERE o.id = ?').get(id) as any;
  
  if (!order) {
    return res.status(404).json({ error: '订单不存在' });
  }
  
  if (req.user?.role === 'store' && req.user.store_id !== order.store_id) {
    return res.status(403).json({ error: '无权访问该订单' });
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  order.items = items;
  res.json(order);
});

router.post('/', authMiddleware, (req: Request, res: Response) => {
  const { store_id, customer_phone, items } = req.body;
  
  let actualStoreId = store_id;
  if (req.user?.role === 'store') {
    actualStoreId = req.user.store_id;
  }

  if (!actualStoreId || !items || items.length === 0) {
    return res.status(400).json({ error: '门店ID和商品列表必填' });
  }

  let totalAmount = 0;
  const orderItems: Array<{product_id: number, product_name: string, quantity: number, unit_price: number, subtotal: number}> = [];

  for (const item of items) {
    const product = db.prepare(`
      SELECT p.name, p.base_price, sp.custom_price, sp.discount_active
      FROM products p 
      LEFT JOIN store_products sp ON p.id = sp.product_id AND sp.store_id = ?
      WHERE p.id = ?
    `).get(actualStoreId, item.product_id) as any;

    if (!product) {
      return res.status(400).json({ error: `商品ID ${item.product_id} 不存在` });
    }

    const unitPrice = product.discount_active && product.custom_price ? product.custom_price : product.base_price;
    const subtotal = unitPrice * item.quantity;
    totalAmount += subtotal;
    orderItems.push({
      product_id: item.product_id,
      product_name: product.name,
      quantity: item.quantity,
      unit_price: unitPrice,
      subtotal
    });
  }

  const orderNo = `ORD${actualStoreId}${Date.now()}`;

  const tx = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO orders (store_id, order_no, customer_phone, total_amount, status)
      VALUES (?, ?, ?, ?, 'completed')
    `).run(actualStoreId, orderNo, customer_phone || null, totalAmount);

    const orderId = result.lastInsertRowid as number;
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const oi of orderItems) {
      insertItem.run(orderId, oi.product_id, oi.product_name, oi.quantity, oi.unit_price, oi.subtotal);
      
      const inv = db.prepare('SELECT * FROM inventory WHERE store_id = ? AND product_id = ?').get(actualStoreId, oi.product_id) as any;
      if (inv) {
        db.prepare('UPDATE inventory SET quantity = MAX(0, quantity - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(oi.quantity, inv.id);
      }
    }
  });
  tx();

  res.json({ message: '订单创建成功', order_no: orderNo });
});

router.get('/store/:storeId/summary', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  const { start_date, end_date } = req.query;

  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权访问该门店数据' });
  }

  let whereSql = 'WHERE store_id = ?';
  const params: any[] = [storeId];
  
  if (start_date) {
    whereSql += ' AND created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    whereSql += ' AND created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }

  const summary = db.prepare(`
    SELECT 
      COUNT(*) as order_count,
      COALESCE(SUM(total_amount), 0) as total_sales,
      COALESCE(AVG(total_amount), 0) as avg_order_value
    FROM orders ${whereSql} AND status = 'completed'
  `).get(...params) as any;

  const repeatCustomer = db.prepare(`
    SELECT COUNT(*) as count FROM (
      SELECT customer_phone, COUNT(*) as cnt 
      FROM orders ${whereSql} AND status = 'completed' AND customer_phone IS NOT NULL
      GROUP BY customer_phone HAVING cnt > 1
    )
  `).get(...params) as any;

  const totalCustomer = db.prepare(`
    SELECT COUNT(DISTINCT customer_phone) as count 
    FROM orders ${whereSql} AND status = 'completed' AND customer_phone IS NOT NULL
  `).get(...params) as any;

  summary.repeat_rate = totalCustomer.count > 0 ? (repeatCustomer.count / totalCustomer.count) : 0;
  summary.unique_customers = totalCustomer.count;

  res.json(summary);
});

export default router;
