import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, hqOnly } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  let sql = `
    SELECT DISTINCT a.*, u.username as creator_name
    FROM announcements a
    LEFT JOIN users u ON a.created_by = u.id
    LEFT JOIN announcement_targets at ON a.id = at.announcement_id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (req.user?.role === 'store') {
    sql += ' AND (a.target_type = ? OR at.store_id = ?)';
    params.push('all', req.user.store_id);
  }

  sql += ' ORDER BY a.created_at DESC';
  const announcements = db.prepare(sql).all(...params);
  res.json(announcements);
});

router.get('/my', authMiddleware, (req: Request, res: Response) => {
  if (req.user?.role !== 'store' || !req.user.store_id) {
    return res.status(403).json({ error: '仅门店用户可查看' });
  }

  const announcements = db.prepare(`
    SELECT 
      a.*,
      at.is_read,
      at.read_at,
      u.username as creator_name
    FROM announcements a
    INNER JOIN announcement_targets at ON a.id = at.announcement_id
    LEFT JOIN users u ON a.created_by = u.id
    WHERE at.store_id = ?
    ORDER BY a.created_at DESC
  `).all(req.user.store_id);

  res.json(announcements);
});

router.post('/', authMiddleware, hqOnly, (req: Request, res: Response) => {
  const { title, content, target_type, store_ids } = req.body;
  
  if (!title || !content || !target_type) {
    return res.status(400).json({ error: '标题、内容和目标类型必填' });
  }

  if (!['all', 'specified'].includes(target_type)) {
    return res.status(400).json({ error: '目标类型无效' });
  }

  if (target_type === 'specified' && (!store_ids || store_ids.length === 0)) {
    return res.status(400).json({ error: '指定门店时必须选择门店' });
  }

  let targetStoreIds: number[] = store_ids || [];
  if (target_type === 'all') {
    const stores = db.prepare("SELECT id FROM stores WHERE status = 'active'").all() as Array<{id: number}>;
    targetStoreIds = stores.map(s => s.id);
  }

  const tx = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO announcements (title, content, target_type, created_by)
      VALUES (?, ?, ?, ?)
    `).run(title, content, target_type, req.user?.id);

    const annId = result.lastInsertRowid as number;
    const insertTarget = db.prepare('INSERT INTO announcement_targets (announcement_id, store_id) VALUES (?, ?)');
    
    for (const sid of targetStoreIds) {
      insertTarget.run(annId, sid);
    }
  });
  tx();

  res.json({ message: '公告已发布' });
});

router.put('/:id/read', authMiddleware, (req: Request, res: Response) => {
  if (req.user?.role !== 'store' || !req.user.store_id) {
    return res.status(403).json({ error: '仅门店用户可标记已读' });
  }

  const id = parseInt(req.params.id);
  db.prepare(`
    UPDATE announcement_targets 
    SET is_read = 1, read_at = CURRENT_TIMESTAMP 
    WHERE announcement_id = ? AND store_id = ?
  `).run(id, req.user.store_id);

  res.json({ message: '已标记为已读' });
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const announcement = db.prepare(`
    SELECT a.*, u.username as creator_name
    FROM announcements a
    LEFT JOIN users u ON a.created_by = u.id
    WHERE a.id = ?
  `).get(id) as any;

  if (!announcement) {
    return res.status(404).json({ error: '公告不存在' });
  }

  const targets = db.prepare(`
    SELECT at.*, s.name as store_name
    FROM announcement_targets at
    LEFT JOIN stores s ON at.store_id = s.id
    WHERE at.announcement_id = ?
    ORDER BY at.is_read, s.name
  `).all(id);

  announcement.targets = targets;
  res.json(announcement);
});

router.get('/unread/count', authMiddleware, (req: Request, res: Response) => {
  if (req.user?.role !== 'store' || !req.user.store_id) {
    return res.json({ count: 0 });
  }

  const result = db.prepare(`
    SELECT COUNT(*) as count
    FROM announcement_targets
    WHERE store_id = ? AND is_read = 0
  `).get(req.user.store_id) as { count: number };

  res.json(result);
});

export default router;
