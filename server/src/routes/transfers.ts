import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { status } = req.query;
  let sql = `
    SELECT 
      tr.*,
      s_from.name as from_store_name,
      s_to.name as to_store_name,
      p.name as product_name,
      p.unit
    FROM transfer_requests tr
    LEFT JOIN stores s_from ON tr.from_store_id = s_from.id
    LEFT JOIN stores s_to ON tr.to_store_id = s_to.id
    INNER JOIN products p ON tr.product_id = p.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (req.user?.role === 'store') {
    sql += ' AND (tr.from_store_id = ? OR tr.to_store_id = ?)';
    params.push(req.user.store_id, req.user.store_id);
  }

  if (status) {
    sql += ' AND tr.status = ?';
    params.push(status);
  }

  sql += ' ORDER BY tr.created_at DESC';
  const requests = db.prepare(sql).all(...params);
  res.json(requests);
});

router.post('/', authMiddleware, (req: Request, res: Response) => {
  const { from_store_id, to_store_id, product_id, quantity, reason } = req.body;
  
  let fromStoreId = from_store_id;
  if (req.user?.role === 'store') {
    fromStoreId = req.user.store_id;
  }

  if (!fromStoreId || !product_id || !quantity || quantity <= 0) {
    return res.status(400).json({ error: '申请门店、商品和数量必填' });
  }

  const fromInv = db.prepare('SELECT * FROM inventory WHERE store_id = ? AND product_id = ?').get(fromStoreId, product_id) as any;
  if (!fromInv) {
    return res.status(400).json({ error: '申请门店无此商品库存记录' });
  }

  if (to_store_id && to_store_id !== fromStoreId) {
    const toInv = db.prepare('SELECT * FROM inventory WHERE store_id = ? AND product_id = ?').get(toStoreId, product_id);
    if (!toInv) {
      return res.status(400).json({ error: '目标门店无此商品记录' });
    }
  }

  db.prepare(`
    INSERT INTO transfer_requests (from_store_id, to_store_id, product_id, quantity, reason, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(fromStoreId, to_store_id || null, product_id, quantity, reason || null);

  res.json({ message: '调拨申请已提交，请等待总部审核' });
});

router.put('/:id/approve', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const request = db.prepare('SELECT * FROM transfer_requests WHERE id = ?').get(id) as any;
  
  if (!request) {
    return res.status(404).json({ error: '调拨申请不存在' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ error: '该申请状态不可审批' });
  }

  if (!request.to_store_id) {
    return res.status(400).json({ error: '该调拨申请未指定目标门店，请先补充目标门店信息' });
  }

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE transfer_requests 
      SET status = 'approved', approver_id = ?, approved_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(req.user?.id, id);

    db.prepare(`
      UPDATE inventory 
      SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP 
      WHERE store_id = ? AND product_id = ?
    `).run(request.quantity, request.from_store_id, request.product_id);

    db.prepare(`
      UPDATE inventory 
      SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP 
      WHERE store_id = ? AND product_id = ?
    `).run(request.quantity, request.to_store_id, request.product_id);

    db.prepare(`
      INSERT INTO transfer_records (request_id, from_store_id, to_store_id, product_id, quantity, operator_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, request.from_store_id, request.to_store_id, request.product_id, request.quantity, req.user?.id);

    db.prepare(`
      UPDATE transfer_requests 
      SET status = 'completed', completed_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(id);
  });
  tx();

  res.json({ message: '调拨申请已批准，库存已更新' });
});

router.put('/:id/reject', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const request = db.prepare('SELECT * FROM transfer_requests WHERE id = ?').get(id);
  
  if (!request) {
    return res.status(404).json({ error: '调拨申请不存在' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ error: '该申请状态不可审批' });
  }

  db.prepare("UPDATE transfer_requests SET status = 'rejected', approver_id = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?").run(req.user?.id, id);
  res.json({ message: '调拨申请已拒绝' });
});

router.get('/records', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { start_date, end_date } = req.query;
  let sql = `
    SELECT 
      tr_rec.*,
      s_from.name as from_store_name,
      s_to.name as to_store_name,
      p.name as product_name,
      p.unit
    FROM transfer_records tr_rec
    LEFT JOIN stores s_from ON tr_rec.from_store_id = s_from.id
    LEFT JOIN stores s_to ON tr_rec.to_store_id = s_to.id
    INNER JOIN products p ON tr_rec.product_id = p.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (start_date) {
    sql += ' AND tr_rec.created_at >= ?';
    params.push(start_date);
  }
  if (end_date) {
    sql += ' AND tr_rec.created_at <= ?';
    params.push(end_date + ' 23:59:59');
  }

  sql += ' ORDER BY tr_rec.created_at DESC';
  const records = db.prepare(sql).all(...params);
  res.json(records);
});

export default router;
