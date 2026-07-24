import pool from './database';

async function initDatabase() {
  const conn = await pool.getConnection();
  try {
    await conn.execute(`CREATE DATABASE IF NOT EXISTS jkyw DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.execute(`USE jkyw`);

    // 1. 部门表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS departments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        parent_id INT DEFAULT NULL,
        manager VARCHAR(50) DEFAULT '',
        phone VARCHAR(20) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 2. 用户表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        real_name VARCHAR(50) NOT NULL,
        phone VARCHAR(20) DEFAULT '',
        email VARCHAR(100) DEFAULT '',
        role ENUM('admin','inspector','repair','owner') NOT NULL COMMENT 'admin=管理员,inspector=巡检,repair=维修,owner=甲方',
        department_id INT DEFAULT NULL,
        avatar VARCHAR(255) DEFAULT '',
        status TINYINT DEFAULT 1 COMMENT '1=正常,0=禁用',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 3. 摄像头表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS cameras (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE COMMENT '摄像头编号',
        name VARCHAR(200) NOT NULL COMMENT '摄像头名称',
        ip VARCHAR(45) DEFAULT '',
        mac VARCHAR(17) DEFAULT '',
        serial_no VARCHAR(100) DEFAULT '' COMMENT '序列号',
        brand VARCHAR(50) DEFAULT '' COMMENT '品牌：Hikvision/Dahua/其他',
        model VARCHAR(100) DEFAULT '' COMMENT '型号',
        type ENUM('box','dome','ptz','bullet','fisheye','thermal','other') DEFAULT 'bullet',
        status ENUM('normal','fault','offline','scrapped') DEFAULT 'normal',
        department_id INT DEFAULT NULL,
        manager_id INT DEFAULT NULL COMMENT '管理人员',
        location VARCHAR(500) DEFAULT '' COMMENT '安装位置描述',
        longitude DECIMAL(10,7) DEFAULT NULL,
        latitude DECIMAL(10,7) DEFAULT NULL,
        install_date DATE DEFAULT NULL,
        warranty_start DATE DEFAULT NULL COMMENT '维保开始日期',
        warranty_end DATE DEFAULT NULL COMMENT '维保结束日期',
        resolution VARCHAR(20) DEFAULT '' COMMENT '分辨率',
        stream_url VARCHAR(500) DEFAULT '' COMMENT '视频流地址',
        qr_code_url VARCHAR(500) DEFAULT '' COMMENT '二维码图片URL',
        platform_type ENUM('hikvision','dahua','manual','other') DEFAULT 'manual',
        platform_id VARCHAR(100) DEFAULT '' COMMENT '第三方平台设备ID',
        remark TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_brand (brand),
        INDEX idx_department (department_id),
        INDEX idx_location (latitude, longitude),
        FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
        FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 4. 故障工单表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS work_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_no VARCHAR(30) NOT NULL UNIQUE COMMENT '工单号',
        camera_id INT NOT NULL,
        reporter_id INT NOT NULL COMMENT '上报人',
        fault_type VARCHAR(50) NOT NULL COMMENT '故障类型：offline/blurry/snow/no_signal/ptz_stuck/damage/other',
        fault_desc TEXT NOT NULL COMMENT '故障描述',
        fault_level ENUM('critical','major','minor') DEFAULT 'minor' COMMENT '严重级别',
        photo_urls JSON DEFAULT NULL COMMENT '故障照片',
        status ENUM('pending','assigned','repairing','done','confirmed','closed') DEFAULT 'pending',
        assigned_to INT DEFAULT NULL COMMENT '维修人员',
        repair_desc TEXT COMMENT '维修描述',
        repair_photos JSON DEFAULT NULL COMMENT '维修照片',
        reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        assigned_at TIMESTAMP NULL,
        repaired_at TIMESTAMP NULL,
        confirmed_at TIMESTAMP NULL,
        closed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_camera (camera_id),
        INDEX idx_reporter (reporter_id),
        INDEX idx_assigned (assigned_to),
        FOREIGN KEY (camera_id) REFERENCES cameras(id) ON DELETE CASCADE,
        FOREIGN KEY (reporter_id) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 5. 巡检记录表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS inspection_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        inspector_id INT NOT NULL,
        camera_id INT NOT NULL,
        result ENUM('normal','abnormal','fault') NOT NULL,
        note TEXT,
        photo_urls JSON DEFAULT NULL,
        longitude DECIMAL(10,7) DEFAULT NULL,
        latitude DECIMAL(10,7) DEFAULT NULL,
        inspected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (inspector_id) REFERENCES users(id),
        FOREIGN KEY (camera_id) REFERENCES cameras(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 6. 同步日志表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS sync_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        platform ENUM('hikvision','dahua') NOT NULL,
        action ENUM('import','update','delete') NOT NULL,
        total_count INT DEFAULT 0,
        success_count INT DEFAULT 0,
        fail_count INT DEFAULT 0,
        detail TEXT,
        synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 7. 操作日志表
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS operation_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        action VARCHAR(50) NOT NULL,
        target_type VARCHAR(50) DEFAULT '',
        target_id INT DEFAULT NULL,
        detail TEXT,
        ip VARCHAR(45) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ 数据库初始化完成');
  } catch (err) {
    console.error('❌ 数据库初始化失败:', err);
    throw err;
  } finally {
    conn.release();
  }
  await pool.end();
}

initDatabase();
