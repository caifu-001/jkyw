import db from '../config/database';

export interface WorkOrder {
  id?: number;
  order_no: string;
  camera_id: number;
  reporter_id: number;
  fault_type: string;
  fault_desc: string;
  fault_level: string;
  photo_urls: string[] | null;
  status: string;
  assigned_to: number | null;
  repair_desc: string;
  repair_photos: string[] | null;
}

const WorkOrderModel = {
  generateOrderNo(): string {
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
    const row = db.prepare(
      `SELECT COUNT(*) as cnt FROM work_orders WHERE order_no LIKE ?`
    ).get(`WO${dateStr}%`) as any;
    const cnt = (row?.cnt || 0) + 1;
    return `WO${dateStr}${String(cnt).padStart(4, '0')}`;
  },

  list(params: {
    page?: number; pageSize?: number; status?: string;
    reporter_id?: number; assigned_to?: number; camera_id?: number; keyword?: string;
  }) {
    const { page = 1, pageSize = 20, status, reporter_id, assigned_to, camera_id, keyword } = params;
    const conditions: string[] = [];
    const values: any[] = [];

    if (status) { conditions.push('w.status = ?'); values.push(status); }
    if (reporter_id) { conditions.push('w.reporter_id = ?'); values.push(reporter_id); }
    if (assigned_to) { conditions.push('w.assigned_to = ?'); values.push(assigned_to); }
    if (camera_id) { conditions.push('w.camera_id = ?'); values.push(camera_id); }
    if (keyword) {
      conditions.push('(w.order_no LIKE ? OR w.fault_desc LIKE ? OR c.name LIKE ?)');
      const kw = `%${keyword}%`;
      values.push(kw, kw, kw);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    const totalRow = db.prepare(`SELECT COUNT(*) as total FROM work_orders w ${where}`).get(...values) as any;
    const total = totalRow?.total || 0;

    const rows = db.prepare(
      `SELECT w.*,
              c.name as camera_name, c.code as camera_code, c.ip as camera_ip, c.location as camera_location,
              r.real_name as reporter_name,
              a.real_name as assignee_name
       FROM work_orders w
       LEFT JOIN cameras c ON w.camera_id = c.id
       LEFT JOIN users r ON w.reporter_id = r.id
       LEFT JOIN users a ON w.assigned_to = a.id
       ${where} ORDER BY w.created_at DESC LIMIT ? OFFSET ?`
    ).all(...values, pageSize, offset);

    return { list: rows, total, page, pageSize };
  },

  getById(id: number): any {
    return db.prepare(
      `SELECT w.*,
              c.name as camera_name, c.code as camera_code, c.ip as camera_ip, c.location as camera_location,
              r.real_name as reporter_name,
              a.real_name as assignee_name
       FROM work_orders w
       LEFT JOIN cameras c ON w.camera_id = c.id
       LEFT JOIN users r ON w.reporter_id = r.id
       LEFT JOIN users a ON w.assigned_to = a.id
       WHERE w.id = ?`
    ).get(id) || null;
  },

  create(data: WorkOrder) {
    const order_no = this.generateOrderNo();
    const info = db.prepare(
      `INSERT INTO work_orders (order_no, camera_id, reporter_id, fault_type, fault_desc,
        fault_level, photo_urls, status, assigned_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(order_no, data.camera_id, data.reporter_id, data.fault_type, data.fault_desc,
      data.fault_level, JSON.stringify(data.photo_urls || []), 'pending', data.assigned_to);
    return { id: Number(info.lastInsertRowid), order_no };
  },

  assign(id: number, assigned_to: number) {
    db.prepare(
      `UPDATE work_orders SET assigned_to = ?, status = 'assigned', assigned_at = datetime('now','localtime')
       WHERE id = ?`
    ).run(assigned_to, id);
  },

  startRepair(id: number) {
    db.prepare(`UPDATE work_orders SET status = 'repairing' WHERE id = ?`).run(id);
  },

  completeRepair(id: number, data: { repair_desc: string; repair_photos: string[] }) {
    db.prepare(
      `UPDATE work_orders SET status = 'done', repair_desc = ?, repair_photos = ?, repaired_at = datetime('now','localtime')
       WHERE id = ?`
    ).run(data.repair_desc, JSON.stringify(data.repair_photos || []), id);
  },

  confirm(id: number) {
    db.prepare(
      `UPDATE work_orders SET status = 'confirmed', confirmed_at = datetime('now','localtime') WHERE id = ?`
    ).run(id);
  },

  close(id: number) {
    db.prepare(
      `UPDATE work_orders SET status = 'closed', closed_at = datetime('now','localtime') WHERE id = ?`
    ).run(id);
  },

  stats(params?: { reporter_id?: number; assigned_to?: number }) {
    const conditions: string[] = [];
    const values: any[] = [];
    if (params?.reporter_id) { conditions.push('reporter_id = ?'); values.push(params.reporter_id); }
    if (params?.assigned_to) { conditions.push('assigned_to = ?'); values.push(params.assigned_to); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status='assigned' THEN 1 ELSE 0 END) as assigned,
        SUM(CASE WHEN status='repairing' THEN 1 ELSE 0 END) as repairing,
        SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as done,
        SUM(CASE WHEN status='confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status='closed' THEN 1 ELSE 0 END) as closed
       FROM work_orders ${where}`
    ).get(...values);
  },
};

export default WorkOrderModel;
