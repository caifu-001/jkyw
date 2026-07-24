import { useEffect, useRef, useState } from 'react';
import { Card, Button, Result, Space, Typography, Divider, message } from 'antd';
import { ScanOutlined, CameraOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Html5Qrcode } from 'html5-qrcode';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

export default function ScannerPage() {
  const navigate = useNavigate();
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scannerRef.current = new Html5Qrcode('qr-reader');
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const startScan = async () => {
    if (!scannerRef.current) return;
    setCameraError(false);
    setLastResult(null);
    setScanning(true);

    try {
      await scannerRef.current.start(
        { facingMode: 'environment' }, // 后置摄像头
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText: string) => {
          // 扫描成功
          setLastResult(decodedText);
          stopScan();
          // 解析二维码内容：期望格式形如 http://xxx/scan?code=CAM-001
          const urlMatch = decodedText.match(/\/scan\?code=([\w-]+)/i);
          if (urlMatch) {
            message.success(`识别到摄像头: ${urlMatch[1]}`, 2);
            setTimeout(() => navigate(`/scan?code=${urlMatch[1]}`), 500);
          } else {
            message.warning('非有效摄像头二维码，请重试', 2);
          }
        },
        () => {
          // 扫描持续失败，不处理
        }
      );
    } catch (err) {
      setCameraError(true);
      setScanning(false);
    }
  };

  const stopScan = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {}
    }
    setScanning(false);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>返回</Button>
          <h2><ScanOutlined /> 扫码识别</h2>
        </Space>
      </div>

      <Card style={{ maxWidth: 480, margin: '0 auto' }}>
        {cameraError ? (
          <Result
            status="warning"
            title="无法访问摄像头"
            subTitle="请检查浏览器是否已授权摄像头权限，或使用 HTTPS 访问"
            extra={
              <Button type="primary" onClick={startScan}>
                重新授权
              </Button>
            }
          />
        ) : (
          <>
            {/* 扫描区域 */}
            <div
              id="qr-reader"
              ref={mountRef}
              style={{
                width: '100%',
                maxWidth: 400,
                margin: '0 auto',
                borderRadius: 8,
                overflow: 'hidden',
                minHeight: scanning ? 320 : 120,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#f5f5f5',
              }}
            >
              {!scanning && (
                <div style={{ textAlign: 'center', color: '#999', padding: 24 }}>
                  <CameraOutlined style={{ fontSize: 48, marginBottom: 12 }} />
                  <br />
                  <Text type="secondary">点击下方按钮开始扫描</Text>
                </div>
              )}
            </div>

            <Divider />

            <div style={{ textAlign: 'center' }}>
              {!scanning ? (
                <Button
                  type="primary"
                  size="large"
                  icon={<ScanOutlined />}
                  onClick={startScan}
                  block
                >
                  打开扫描器
                </Button>
              ) : (
                <Button
                  size="large"
                  danger
                  onClick={stopScan}
                  block
                >
                  停止扫描
                </Button>
              )}
            </div>
          </>
        )}

        {lastResult && (
          <div style={{ marginTop: 16, padding: 12, background: '#f6ffed', borderRadius: 6 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>上次识别结果：</Text>
            <br />
            <Text code style={{ wordBreak: 'break-all' }}>{lastResult}</Text>
          </div>
        )}

        <Divider />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', textAlign: 'center' }}>
          将二维码对准框内即可自动识别，无需拍照
        </Text>
      </Card>
    </div>
  );
}
