import db from './database';

function init() {
  db.exec(`
    -- 1. 部门表
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER DEFAULT NULL,
      manager TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL
    );

    -- 2. 用户表
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      real_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('admin','inspector','repair','owner')),
      department_id INTEGER DEFAULT NULL,
      avatar TEXT DEFAULT '',
      status INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
    );

    -- 3. 摄像头表
    CREATE TABLE IF NOT EXISTS cameras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      ip TEXT DEFAULT '',
      mac TEXT DEFAULT '',
      serial_no TEXT DEFAULT '',
      brand TEXT DEFAULT '',
      model TEXT DEFAULT '',
      type TEXT DEFAULT 'bullet',
      status TEXT DEFAULT 'normal' CHECK(status IN ('normal','fault','offline','scrapped')),
      department_id INTEGER DEFAULT NULL,
      manager_id INTEGER DEFAULT NULL,
      location TEXT DEFAULT '',
      longitude REAL DEFAULT NULL,
      latitude REAL DEFAULT NULL,
      install_date TEXT DEFAULT NULL,
      warranty_start TEXT DEFAULT NULL,
      warranty_end TEXT DEFAULT NULL,
      resolution TEXT DEFAULT '',
      stream_url TEXT DEFAULT '',
      qr_code_url TEXT DEFAULT '',
      platform_type TEXT DEFAULT 'manual',
      platform_id TEXT DEFAULT '',
      remark TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
      FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cameras_status ON cameras(status);
    CREATE INDEX IF NOT EXISTS idx_cameras_brand ON cameras(brand);
    CREATE INDEX IF NOT EXISTS idx_cameras_dept ON cameras(department_id);

    -- 4. 故障工单表
    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT NOT NULL UNIQUE,
      camera_id INTEGER NOT NULL,
      reporter_id INTEGER NOT NULL,
      fault_type TEXT NOT NULL,
      fault_desc TEXT NOT NULL,
      fault_level TEXT DEFAULT 'minor' CHECK(fault_level IN ('critical','major','minor')),
      photo_urls TEXT DEFAULT '[]',
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','assigned','repairing','done','confirmed','closed')),
      assigned_to INTEGER DEFAULT NULL,
      repair_desc TEXT DEFAULT '',
      repair_photos TEXT DEFAULT '[]',
      reported_at TEXT DEFAULT (datetime('now','localtime')),
      assigned_at TEXT DEFAULT NULL,
      repaired_at TEXT DEFAULT NULL,
      confirmed_at TEXT DEFAULT NULL,
      closed_at TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE CASCADE,
      FOREIGN KEY (reporter_id) REFERENCES users(id),
      FOREIGN KEY (assigned_to) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_wo_status ON work_orders(status);
    CREATE INDEX IF NOT EXISTS idx_wo_camera ON work_orders(camera_id);

    -- 5. 巡检记录表
    CREATE TABLE IF NOT EXISTS inspection_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inspector_id INTEGER NOT NULL,
      camera_id INTEGER NOT NULL,
      result TEXT NOT NULL CHECK(result IN ('normal','abnormal','fault')),
      note TEXT DEFAULT '',
      photo_urls TEXT DEFAULT '[]',
      longitude REAL DEFAULT NULL,
      latitude REAL DEFAULT NULL,
      inspected_at TEXT DEFAULT (datetime('now','localtime')),
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (inspector_id) REFERENCES users(id),
      FOREIGN KEY (camera_id) REFERENCES cameras(id)
    );

    -- 6. 同步日志表
    CREATE TABLE IF NOT EXISTS sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL CHECK(platform IN ('hikvision','dahua')),
      action TEXT NOT NULL CHECK(action IN ('import','update','delete')),
      total_count INTEGER DEFAULT 0,
      success_count INTEGER DEFAULT 0,
      fail_count INTEGER DEFAULT 0,
      detail TEXT DEFAULT '',
      synced_at TEXT DEFAULT (datetime('now','localtime'))
    );

    -- 7. 操作日志表
    CREATE TABLE IF NOT EXISTS operation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT DEFAULT '',
      target_id INTEGER DEFAULT NULL,
      detail TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  console.log('✅ 数据库初始化完成（7张表）');
  console.log('📁 数据库文件:', require('path').resolve(process.env.DB_PATH || 'server/data/jkyw.db'));
}

init();
