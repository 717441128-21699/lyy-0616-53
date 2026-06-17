import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.get('/overview', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { start_date, end_date } = req.query;
  
  let whereSql = "WHERE o.status = 'completed'";
  const params: any[] = [];

  if (start_date) {
    whereSql += ' AND o.created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    whereSql += ' AND o.created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }

  const overall = db.prepare(`
    SELECT 
      COUNT(*) as total_orders,
      COALESCE(SUM(o.total_amount), 0) as total_sales,
      COALESCE(AVG(o.total_amount), 0) as avg_order_value
    FROM orders o ${whereSql}
  `).get(...params) as any;

  const storeCount = db.prepare("SELECT COUNT(*) as count FROM stores WHERE status = 'active'").get() as { count: number };
  const productCount = db.prepare("SELECT COUNT(*) as count FROM products WHERE status = 'active'").get() as { count: number };
  const pendingApplications = db.prepare("SELECT COUNT(*) as count FROM stores WHERE status = 'pending'").get() as { count: number };
  const pendingTransfers = db.prepare("SELECT COUNT(*) as count FROM transfer_requests WHERE status = 'pending'").get() as { count: number };

  res.json({
    ...overall,
    active_store_count: storeCount.count,
    active_product_count: productCount.count,
    pending_applications: pendingApplications.count,
    pending_transfers: pendingTransfers.count
  });
});

router.get('/store-comparison', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { start_date, end_date, region } = req.query;
  
  let storeWhere = "WHERE s.status = 'active'";
  const storeParams: any[] = [];
  if (region) {
    storeWhere += ' AND s.region = ?';
    storeParams.push(region);
  }

  const stores = db.prepare(`SELECT id, name, region FROM stores ${storeWhere}`).all(...storeParams) as Array<{id: number, name: string, region: string}>;
  
  let orderWhere = "AND o.status = 'completed'";
  const orderParams: any[] = [];
  if (start_date) {
    orderWhere += ' AND o.created_at >= ?';
    orderParams.push(start_date);
  }
  if (end_date) {
    orderWhere += ' AND o.created_at <= ?';
    orderParams.push(end_date + ' 23:59:59');
  }

  const result = stores.map(store => {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as order_count,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(AVG(total_amount), 0) as avg_order_value
      FROM orders o WHERE store_id = ? ${orderWhere}
    `).get(store.id, ...orderParams) as any;

    const repeatCustomer = db.prepare(`
      SELECT COUNT(*) as count FROM (
        SELECT customer_phone, COUNT(*) as cnt 
        FROM orders o 
        WHERE store_id = ? ${orderWhere} AND customer_phone IS NOT NULL
        GROUP BY customer_phone HAVING cnt > 1
      )
    `).get(store.id, ...orderParams) as any;

    const totalCustomer = db.prepare(`
      SELECT COUNT(DISTINCT customer_phone) as count 
      FROM orders o 
      WHERE store_id = ? ${orderWhere} AND customer_phone IS NOT NULL
    `).get(store.id, ...orderParams) as any;

    return {
      ...store,
      ...stats,
      repeat_rate: totalCustomer.count > 0 ? (repeatCustomer.count / totalCustomer.count) : 0,
      unique_customers: totalCustomer.count
    };
  });

  res.json(result);
});

router.get('/sales-trend', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { dimension = 'day', store_id, region, start_date, end_date } = req.query;
  
  let dateFormat = '%Y-%m-%d';
  if (dimension === 'month') {
    dateFormat = '%Y-%m';
  } else if (dimension === 'week') {
    dateFormat = '%Y-%W';
  }

  let whereSql = "WHERE o.status = 'completed'";
  const params: any[] = [];

  if (store_id) {
    whereSql += ' AND o.store_id = ?';
    params.push(store_id);
  }
  if (region) {
    whereSql += ' AND o.store_id IN (SELECT id FROM stores WHERE region = ?)';
    params.push(region);
  }
  if (start_date) {
    whereSql += ' AND o.created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    whereSql += ' AND o.created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }

  const trend = db.prepare(`
    SELECT 
      strftime(?, o.created_at) as period,
      COUNT(*) as order_count,
      COALESCE(SUM(o.total_amount), 0) as total_sales,
      COALESCE(AVG(o.total_amount), 0) as avg_order_value
    FROM orders o
    ${whereSql}
    GROUP BY period
    ORDER BY period
  `).all(dateFormat, ...params);

  res.json(trend);
});

router.get('/region-summary', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { start_date, end_date } = req.query;
  
  let orderWhere = "AND o.status = 'completed'";
  const orderParams: any[] = [];
  if (start_date) {
    orderWhere += ' AND o.created_at >= ?';
    orderParams.push(start_date);
  }
  if (end_date) {
    orderWhere += ' AND o.created_at <= ?';
    orderParams.push(end_date + ' 23:59:59');
  }

  const regions = db.prepare(`
    SELECT 
      s.region,
      COUNT(DISTINCT s.id) as store_count,
      COUNT(o.id) as order_count,
      COALESCE(SUM(o.total_amount), 0) as total_sales,
      COALESCE(AVG(o.total_amount), 0) as avg_order_value
    FROM stores s
    LEFT JOIN orders o ON s.id = o.store_id ${orderWhere}
    WHERE s.region IS NOT NULL AND s.region != '' AND s.status = 'active'
    GROUP BY s.region
    ORDER BY total_sales DESC
  `).all(...orderParams);

  res.json(regions);
});

router.get('/top-products', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { start_date, end_date, limit = 10 } = req.query;
  
  let whereSql = "WHERE o.status = 'completed'";
  const params: any[] = [];
  if (start_date) {
    whereSql += ' AND o.created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    whereSql += ' AND o.created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }
  params.push(parseInt(limit as string));

  const products = db.prepare(`
    SELECT 
      oi.product_id,
      oi.product_name,
      p.category,
      SUM(oi.quantity) as total_quantity,
      SUM(oi.subtotal) as total_sales
    FROM order_items oi
    INNER JOIN orders o ON oi.order_id = o.id
    LEFT JOIN products p ON oi.product_id = p.id
    ${whereSql}
    GROUP BY oi.product_id
    ORDER BY total_sales DESC
    LIMIT ?
  `).all(...params);

  res.json(products);
});

router.get('/store/:storeId/trend', authMiddleware, (req: Request, res: Response) => {
  const storeId = parseInt(req.params.storeId);
  
  if (req.user?.role === 'store' && req.user.store_id !== storeId) {
    return res.status(403).json({ error: '无权访问' });
  }

  const { dimension = 'day', start_date, end_date } = req.query;
  
  let dateFormat = '%Y-%m-%d';
  if (dimension === 'month') {
    dateFormat = '%Y-%m';
  }

  let whereSql = "WHERE o.store_id = ? AND o.status = 'completed'";
  const params: any[] = [storeId];
  if (start_date) {
    whereSql += ' AND o.created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    whereSql += ' AND o.created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }

  const trend = db.prepare(`
    SELECT 
      strftime(?, o.created_at) as period,
      COUNT(*) as order_count,
      COALESCE(SUM(o.total_amount), 0) as total_sales
    FROM orders o
    ${whereSql}
    GROUP BY period
    ORDER BY period
  `).all(dateFormat, ...params);

  res.json(trend);
});

export default router;
