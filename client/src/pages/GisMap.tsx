import { useEffect, useState, useRef } from 'react';
import { Card, Tag, Spin, Descriptions, Drawer } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import { cameraApi } from '@/services';
import { cameraStatusMap } from '@/utils/constants';
import type { GeoCamera } from '@/types';

// 简易地图渲染器 - 使用 Leaflet CDN
export default function GisMap() {
  const [cameras, setCameras] = useState<GeoCamera[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GeoCamera | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    // 加载 Leaflet CSS + JS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = initMap;
    document.body.appendChild(script);

    return () => {
      document.head.removeChild(link);
      document.body.removeChild(script);
    };
  }, []);

  const initMap = async () => {
    const L = (window as any).L;
    if (!L) return;

    // 默认定位到北京
    const map = L.map('map').setView([39.9042, 116.4074], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);
    mapRef.current = map;

    // 加载标注数据
    try {
      const res = await cameraApi.geoData();
      const data = res.data.data || [];
      setCameras(data);
      setLoading(false);

      const markers = data.map((cam: GeoCamera) => {
        if (!cam.latitude || !cam.longitude) return null;
        const color = cameraStatusMap[cam.status]?.color === 'green' ? '#52c41a'
          : cameraStatusMap[cam.status]?.color === 'red' ? '#ff4d4f'
          : cameraStatusMap[cam.status]?.color === 'orange' ? '#faad14'
          : '#999';

        const icon = L.divIcon({
          html: `<div style="background:${color};width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;">📷</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([cam.latitude, cam.longitude], { icon })
          .addTo(map)
          .bindPopup(`<b>${cam.name}</b><br/>编号: ${cam.code}<br/>IP: ${cam.ip}<br/>位置: ${cam.location}`);

        marker.on('click', () => {
          setSelected(cam);
          setDrawerOpen(true);
        });

        return marker;
      }).filter(Boolean);
      markersRef.current = markers;

      // 如果有标注数据，自动缩放适配
      if (markers.length > 0) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    } catch {
      setLoading(false);
    }
  };

  const showAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const L = (window as any).L;
    if (markersRef.current.length > 0) {
      const group = L.featureGroup(markersRef.current);
      map.fitBounds(group.getBounds().pad(0.1));
    } else {
      map.setView([39.9042, 116.4074], 5);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2><EnvironmentOutlined /> GIS地图监控</h2>
      </div>
      <Card
        extra={
          <span style={{ fontSize: 12, color: '#999' }}>
            {cameras.length} 个摄像头已标注 · {cameras.filter(c => c.status === 'fault').length} 个故障
          </span>
        }
      >
        {loading && <Spin style={{ display: 'block', margin: '20px auto' }} />}
        <div id="map" className="map-container" />
      </Card>

      {/* 图例 */}
      <Card size="small" style={{ marginTop: 8 }}>
        <span style={{ marginRight: 24 }}>图例：</span>
        <Tag color="green">正常</Tag>
        <Tag color="red">故障</Tag>
        <Tag color="orange">离线</Tag>
        <Tag>报废</Tag>
      </Card>

      {/* 详情抽屉 */}
      <Drawer title="摄像头详情" open={drawerOpen} onClose={() => setDrawerOpen(false)} width={400}>
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="编号">{selected.code}</Descriptions.Item>
            <Descriptions.Item label="名称">{selected.name}</Descriptions.Item>
            <Descriptions.Item label="IP">{selected.ip}</Descriptions.Item>
            <Descriptions.Item label="品牌">{selected.brand}</Descriptions.Item>
            <Descriptions.Item label="位置">{selected.location}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={cameraStatusMap[selected.status]?.color}>
                {cameraStatusMap[selected.status]?.text}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="经纬度">
              {selected.longitude?.toFixed(6)}, {selected.latitude?.toFixed(6)}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
