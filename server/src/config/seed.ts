import db from './database';
import bcrypt from 'bcryptjs';

async function seed() {
  console.log('🌱 开始填充种子数据...');

  // --- 管理员 ---
  const adminPwd = await bcrypt.hash('admin123', 10);
  db.prepare(`INSERT OR IGNORE INTO users (username, password, real_name, role, status) VALUES (?, ?, ?, ?, ?)`)
    .run('admin', adminPwd, '系统管理员', 'admin', 1);

  // --- 部门 ---
  const deptInsert = db.prepare(`INSERT OR IGNORE INTO departments (id, name, parent_id, manager) VALUES (?, ?, ?, ?)`);
  deptInsert.run(1, '总公司', null, '张总');
  deptInsert.run(2, '安保部', 1, '李队长');
  deptInsert.run(3, 'IT运维部', 1, '王工');
  deptInsert.run(4, '行政部', 1, '赵主任');

  // --- 各角色用户 ---
  const userInsert = db.prepare(`INSERT OR IGNORE INTO users (username, password, real_name, phone, email, role, department_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const pwd = await bcrypt.hash('123456', 10);

  userInsert.run('inspector1', pwd, '张巡检', '13800001111', 'zhang@test.com', 'inspector', 2, 1);
  userInsert.run('inspector2', pwd, '李巡检', '13800002222', 'li@test.com', 'inspector', 2, 1);
  userInsert.run('repair1', pwd, '王维修', '13800003333', 'wang@test.com', 'repair', 3, 1);
  userInsert.run('repair2', pwd, '赵维修', '13800004444', 'zhao@test.com', 'repair', 3, 1);
  userInsert.run('owner1', pwd, '陈总', '13800005555', 'chen@test.com', 'owner', 4, 1);

  // --- 摄像头 ---
  const camInsert = db.prepare(`INSERT OR IGNORE INTO cameras (code, name, ip, mac, serial_no, brand, model, type, status, department_id, manager_id, location, longitude, latitude, install_date, warranty_start, warranty_end, resolution, stream_url, platform_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  camInsert.run('CAM-001', '大门入口摄像头', '192.168.1.101', 'AA:BB:CC:DD:01:01', 'SN-HK-2024001', 'Hikvision', 'DS-2CD2T47G2-L', 'bullet', 'normal', 2, 3, '公司正门入口', 116.397428, 39.909204, '2024-01-15', '2024-01-15', '2027-01-14', '4MP', 'rtsp://192.168.1.101:554/stream1', 'hikvision');
  camInsert.run('CAM-002', '停车场东区摄像头', '192.168.1.102', 'AA:BB:CC:DD:01:02', 'SN-HK-2024002', 'Hikvision', 'DS-2CD2T47G2-L', 'bullet', 'normal', 2, 3, '地下停车场东区', 116.398000, 39.908500, '2024-01-15', '2024-01-15', '2027-01-14', '4MP', 'rtsp://192.168.1.102:554/stream1', 'hikvision');
  camInsert.run('CAM-003', '办公楼大厅摄像头', '192.168.1.103', 'AA:BB:CC:DD:01:03', 'SN-DH-2024001', 'Dahua', 'DH-IPC-HDW5442TM-AS', 'dome', 'fault', 3, 3, '办公楼一楼大厅', 116.397800, 39.909000, '2024-02-20', '2024-02-20', '2027-02-19', '5MP', 'rtsp://192.168.1.103:554/stream1', 'dahua');
  camInsert.run('CAM-004', '仓库后门摄像头', '192.168.1.104', 'AA:BB:CC:DD:01:04', 'SN-HK-2024003', 'Hikvision', 'DS-2CD2346G2-I', 'dome', 'normal', 3, 3, '仓库后门', 116.398500, 39.908800, '2024-03-10', '2024-03-10', '2027-03-09', '4MP', 'rtsp://192.168.1.104:554/stream1', 'hikvision');
  camInsert.run('CAM-005', '围墙西南角摄像头', '192.168.1.105', 'AA:BB:CC:DD:01:05', 'SN-HK-2024004', 'Hikvision', 'DS-2CD2686G2-IZS', 'bullet', 'offline', 2, 3, '厂区西南角围墙', 116.396500, 39.908000, '2024-04-01', '2024-04-01', '2027-03-31', '8MP', 'rtsp://192.168.1.105:554/stream1', 'hikvision');

  // --- 示例工单 ---
  const woInsert = db.prepare(`INSERT OR IGNORE INTO work_orders (order_no, camera_id, reporter_id, fault_type, fault_desc, fault_level, photo_urls, status, assigned_to, reported_at, assigned_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  woInsert.run('WO202607240001', 3, 2, 'fault', '摄像头画面模糊，无法看清人员面部特征', 'minor', '[]', 'repairing', 4, '2026-07-24 10:30:00', '2026-07-24 11:00:00');
  woInsert.run('WO202607240002', 5, 2, 'offline', '设备完全掉线，ping不通，可能网线松动', 'major', '[]', 'pending', null, '2026-07-24 12:00:00', null);

  console.log('✅ 种子数据填充完成！');
  console.log('');
  console.log('📋 默认账号：');
  console.log('   管理员: admin / admin123');
  console.log('   巡检:   inspector1 / 123456');
  console.log('   维修:   repair1 / 123456');
  console.log('   甲方:   owner1 / 123456');
}

seed();
