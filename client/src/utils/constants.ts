// 角色名称映射
export const roleMap: Record<string, string> = {
  admin: '管理员',
  inspector: '巡检人员',
  repair: '维修人员',
  owner: '甲方人员',
};

// 摄像头状态映射
export const cameraStatusMap: Record<string, { text: string; color: string }> = {
  normal: { text: '正常', color: 'green' },
  fault: { text: '故障', color: 'red' },
  offline: { text: '离线', color: 'orange' },
  scrapped: { text: '报废', color: 'default' },
};

// 摄像头类型映射
export const cameraTypeMap: Record<string, string> = {
  box: '盒式',
  dome: '半球',
  ptz: '云台',
  bullet: '枪机',
  fisheye: '鱼眼',
  thermal: '热成像',
  other: '其他',
};

// 工单状态映射
export const orderStatusMap: Record<string, { text: string; color: string }> = {
  pending: { text: '待派单', color: 'processing' },
  assigned: { text: '已派单', color: 'warning' },
  repairing: { text: '维修中', color: 'orange' },
  done: { text: '已完成', color: 'cyan' },
  confirmed: { text: '已确认', color: 'green' },
  closed: { text: '已关闭', color: 'default' },
};

// 故障类型映射
export const faultTypeMap: Record<string, string> = {
  offline: '离线',
  blurry: '画面模糊',
  snow: '雪花/噪点',
  no_signal: '无信号',
  ptz_stuck: '云台卡滞',
  damage: '物理损坏',
  other: '其他',
};

// 故障级别映射
export const faultLevelMap: Record<string, { text: string; color: string }> = {
  critical: { text: '严重', color: 'red' },
  major: { text: '重要', color: 'orange' },
  minor: { text: '一般', color: 'blue' },
};

// 品牌映射
export const brandMap: Record<string, string> = {
  Hikvision: '海康威视',
  Dahua: '大华',
  Uniview: '宇视',
  Tiandy: '天地伟业',
  other: '其他',
};

// 平台类型
export const platformMap: Record<string, string> = {
  hikvision: '海康平台',
  dahua: '大华平台',
  manual: '手动录入',
  other: '其他',
};
