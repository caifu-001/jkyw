import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import db from '../config/database';

export const departmentController = {
  list(req: AuthRequest, res: Response) {
    const rows = db.prepare('SELECT * FROM departments ORDER BY parent_id, id').all();
    res.json({ code: 0, data: rows });
  },

  tree(req: AuthRequest, res: Response) {
    const list = db.prepare('SELECT * FROM departments ORDER BY parent_id, id').all() as any[];
    const map = new Map<number, any>();
    const roots: any[] = [];
    list.forEach(item => {
      map.set(item.id, { ...item, children: [] });
    });
    list.forEach(item => {
      const node = map.get(item.id);
      if (item.parent_id && map.has(item.parent_id)) {
        map.get(item.parent_id).children.push(node);
      } else {
        roots.push(node);
      }
    });
    res.json({ code: 0, data: roots });
  },

  create(req: AuthRequest, res: Response) {
    const { name, parent_id, manager, phone } = req.body;
    db.prepare(
      'INSERT INTO departments (name, parent_id, manager, phone) VALUES (?, ?, ?, ?)'
    ).run(name, parent_id || null, manager || '', phone || '');
    res.json({ code: 0, message: '创建成功' });
  },

  update(req: AuthRequest, res: Response) {
    const { name, parent_id, manager, phone } = req.body;
    db.prepare(
      'UPDATE departments SET name=?, parent_id=?, manager=?, phone=?, updated_at=datetime(\'now\',\'localtime\') WHERE id=?'
    ).run(name, parent_id || null, manager || '', phone || '', req.params.id);
    res.json({ code: 0, message: '更新成功' });
  },

  remove(req: AuthRequest, res: Response) {
    db.prepare('DELETE FROM departments WHERE id=?').run(req.params.id);
    res.json({ code: 0, message: '删除成功' });
  },
};
