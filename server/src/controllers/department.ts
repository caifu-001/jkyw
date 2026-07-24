import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';

export const departmentController = {
  async list(req: AuthRequest, res: Response) {
    const [rows] = await pool.query(
      'SELECT * FROM departments ORDER BY parent_id, id'
    );
    res.json({ code: 0, data: rows });
  },

  async tree(req: AuthRequest, res: Response) {
    const [rows] = await pool.query(
      'SELECT * FROM departments ORDER BY parent_id, id'
    );
    const list = rows as any[];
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

  async create(req: AuthRequest, res: Response) {
    const { name, parent_id, manager, phone } = req.body;
    await pool.query(
      'INSERT INTO departments (name, parent_id, manager, phone) VALUES (?, ?, ?, ?)',
      [name, parent_id || null, manager || '', phone || '']
    );
    res.json({ code: 0, message: '创建成功' });
  },

  async update(req: AuthRequest, res: Response) {
    const { name, parent_id, manager, phone } = req.body;
    await pool.query(
      'UPDATE departments SET name=?, parent_id=?, manager=?, phone=? WHERE id=?',
      [name, parent_id || null, manager || '', phone || '', req.params.id]
    );
    res.json({ code: 0, message: '更新成功' });
  },

  async remove(req: AuthRequest, res: Response) {
    await pool.query('DELETE FROM departments WHERE id=?', [req.params.id]);
    res.json({ code: 0, message: '删除成功' });
  },
};
