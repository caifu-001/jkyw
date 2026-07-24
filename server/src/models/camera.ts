import pool from '../config/database';

export interface Camera {
  id?: number;
  code: string;
  name: string;
  ip: string;
  mac: string;
  serial_no: string;
  brand: string;
  model: string;
  type: string;
  status: string;
  department_id: number | null;
  manager_id: number | null;
  location: string;
  longitude: number | null;
  latitude: number | null;
  install_date: string | null;
  warranty_start: string | null;
  warranty_end: string | null;
  resolution: string;
  stream_url: string;
  qr_code_url: string;
  platform_type: string;
  platform_id: string;
  remark: string;
}

const CameraModel = {
  async list(params: {
    page?: number; pageSize?: number; status?: string; brand?: string;
    department_id?: number; keyword?: string; type?: string;
  }) {
    const { page = 1, pageSize = 20, status, brand, department_id, keyword, type } = params;
    const conditions: string[] = [];
    const values: any[] = [];

    if (status) { conditions.push('c.status = ?'); values.push(status); }
    if (brand) { conditions.push('c.brand = ?'); values.push(brand); }
    if (department_id) { conditions.push('c.department_id = ?'); values.push(department_id); }
    if (type) { conditions.push('c.type = ?'); values.push(type); }
    if (keyword) {
      conditions.push('(c.name LIKE ? OR c.ip LIKE ? OR c.code LIKE ? OR c.location LIKE ? OR c.serial_no LIKE ?)');
      const kw = `%${keyword}%`;
      values.push(kw, kw, kw, kw, kw);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    const [rows] = await pool.query(
      `SELECT c.*, d.name as department_name, u.real_name as manager_name
       FROM cameras c
       LEFT JOIN departments d ON c.department_id = d.id
       LEFT JOIN users u ON c.manager_id = u.id
       ${where} ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`,
      [...values, pageSize, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM cameras c ${where}`,
      values
    ) as any;

    return { list: rows, total, page, pageSize };
  },

  async getById(id: number) {
    const [rows] = await pool.query(
      `SELECT c.*, d.name as department_name, u.real_name as manager_name
       FROM cameras c
       LEFT JOIN departments d ON c.department_id = d.id
       LEFT JOIN users u ON c.manager_id = u.id
       WHERE c.id = ?`, [id]
    );
    return (rows as any[])[0] || null;
  },

  async getByCode(code: string) {
    const [rows] = await pool.query('SELECT * FROM cameras WHERE code = ?', [code]);
    return (rows as any[])[0] || null;
  },

  async create(data: Camera) {
    const [result] = await pool.query(
      `INSERT INTO cameras (code, name, ip, mac, serial_no, brand, model, type, status,
        department_id, manager_id, location, longitude, latitude, install_date,
        warranty_start, warranty_end, resolution, stream_url, qr_code_url,
        platform_type, platform_id, remark)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.code, data.name, data.ip, data.mac, data.serial_no, data.brand, data.model,
       data.type, data.status, data.department_id, data.manager_id, data.location,
       data.longitude, data.latitude, data.install_date, data.warranty_start,
       data.warranty_end, data.resolution, data.stream_url, data.qr_code_url,
       data.platform_type, data.platform_id, data.remark]
    );
    return (result as any).insertId;
  },

  async update(id: number, data: Partial<Camera>) {
    const fields = Object.keys(data).filter(k => data[k as keyof Camera] !== undefined);
    if (fields.length === 0) return;
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f as keyof Camera]);
    await pool.query(`UPDATE cameras SET ${sets} WHERE id = ?`, [...values, id]);
  },

  async delete(id: number) {
    await pool.query('DELETE FROM cameras WHERE id = ?', [id]);
  },

  async batchImport(list: Camera[]) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      let inserted = 0, updated = 0;
      for (const item of list) {
        const existing = (await conn.query('SELECT id FROM cameras WHERE code = ?', [item.code]) as any)[0][0];
        if (existing) {
          await CameraModel.update(existing.id, item);
          updated++;
        } else {
          await conn.query(
            `INSERT INTO cameras (code, name, ip, mac, serial_no, brand, model, type, status,
              department_id, manager_id, location, longitude, latitude, install_date,
              warranty_start, warranty_end, resolution, stream_url, qr_code_url,
              platform_type, platform_id, remark)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [item.code, item.name, item.ip, item.mac, item.serial_no, item.brand, item.model,
             item.type, item.status, item.department_id, item.manager_id, item.location,
             item.longitude, item.latitude, item.install_date, item.warranty_start,
             item.warranty_end, item.resolution, item.stream_url, item.qr_code_url,
             item.platform_type, item.platform_id, item.remark]
          );
          inserted++;
        }
      }
      await conn.commit();
      return { inserted, updated };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async stats() {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='normal' THEN 1 ELSE 0 END) as normal_count,
        SUM(CASE WHEN status='fault' THEN 1 ELSE 0 END) as fault_count,
        SUM(CASE WHEN status='offline' THEN 1 ELSE 0 END) as offline_count,
        SUM(CASE WHEN status='scrapped' THEN 1 ELSE 0 END) as scrapped_count
      FROM cameras
    `);
    return (rows as any[])[0];
  },

  async geoList(params: { swLng?: number; swLat?: number; neLng?: number; neLat?: number }) {
    let where = 'WHERE c.latitude IS NOT NULL AND c.longitude IS NOT NULL';
    const values: any[] = [];
    if (params.swLng && params.swLat && params.neLng && params.neLat) {
      where += ' AND c.latitude BETWEEN ? AND ? AND c.longitude BETWEEN ? AND ?';
      values.push(params.swLat, params.neLat, params.swLng, params.neLng);
    }
    const [rows] = await pool.query(
      `SELECT c.id, c.code, c.name, c.status, c.longitude, c.latitude, c.location, c.brand, c.ip
       FROM cameras c ${where} LIMIT 2000`, values
    );
    return rows;
  },
};

export default CameraModel;
