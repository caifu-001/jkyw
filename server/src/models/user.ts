import pool from '../config/database';
import bcrypt from 'bcryptjs';

export interface User {
  id?: number;
  username: string;
  password?: string;
  real_name: string;
  phone: string;
  email: string;
  role: 'admin' | 'inspector' | 'repair' | 'owner';
  department_id: number | null;
  avatar: string;
  status: number;
}

const UserModel = {
  async findByUsername(username: string) {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    return (rows as any[])[0] || null;
  },

  async findById(id: number) {
    const [rows] = await pool.query(
      `SELECT u.*, d.name as department_name
       FROM users u LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.id = ?`, [id]
    );
    return (rows as any[])[0] || null;
  },

  async list(params: { role?: string; department_id?: number; keyword?: string; page?: number; pageSize?: number }) {
    const { role, department_id, keyword, page = 1, pageSize = 20 } = params;
    const conditions: string[] = [];
    const values: any[] = [];
    if (role) { conditions.push('u.role = ?'); values.push(role); }
    if (department_id) { conditions.push('u.department_id = ?'); values.push(department_id); }
    if (keyword) {
      conditions.push('(u.real_name LIKE ? OR u.username LIKE ? OR u.phone LIKE ?)');
      const kw = `%${keyword}%`;
      values.push(kw, kw, kw);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.real_name, u.phone, u.email, u.role, u.avatar, u.status,
              d.name as department_name, u.created_at
       FROM users u LEFT JOIN departments d ON u.department_id = d.id
       ${where} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      [...values, pageSize, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM users u ${where}`, values) as any;
    return { list: rows, total, page, pageSize };
  },

  async create(data: User) {
    const hashedPwd = await bcrypt.hash(data.password || '123456', 10);
    await pool.query(
      `INSERT INTO users (username, password, real_name, phone, email, role, department_id, avatar, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.username, hashedPwd, data.real_name, data.phone, data.email, data.role,
       data.department_id, data.avatar || '', data.status ?? 1]
    );
  },

  async update(id: number, data: Partial<User>) {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.password) {
      fields.push('password = ?');
      values.push(await bcrypt.hash(data.password, 10));
    }
    for (const [k, v] of Object.entries(data)) {
      if (k !== 'password' && k !== 'id' && v !== undefined) {
        fields.push(`${k} = ?`);
        values.push(v);
      }
    }
    if (fields.length) {
      await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
    }
  },

  async delete(id: number) {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
  },

  async comparePassword(inputPwd: string, hashedPwd: string) {
    return bcrypt.compare(inputPwd, hashedPwd);
  },

  // 获取维修人员列表（工单派单用）
  async getRepairers() {
    const [rows] = await pool.query(
      `SELECT id, username, real_name, phone FROM users WHERE role = 'repair' AND status = 1`
    );
    return rows;
  },
};

export default UserModel;
