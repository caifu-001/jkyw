import { useEffect, useRef, useState } from 'react';
import { Card, Button, Result, Space, Typography, Divider, message } from 'antd';
import { ScanOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

export default function ScannerPage() {
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<any>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
      }
    };
  }, []);

  const startScan = async () => {
    setError(false);
    setErrorMsg('');

    try {
      const { Html5QrcodeScanner } = await import('html5-qrcode');

      if (scannerRef.current) {
        await scannerRef.current.clear();
      }

      const scanner = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          rememberLastUsedCamera: false,
          supportedScanTypes: [],
        },
        /* verbose= */ false
      );

      scannerRef.current = scanner;
      setScanning(true);

      scanner.render(
        (decodedText: string) => {
          // 扫描成功回调
          const urlMatch = decodedText.match(/\/scan\?code=([\w-]+)/i);
          if (urlMatch) {
            message.success(`识别到摄像头: ${urlMatch[1]}`);
            scanner.clear();
            setScanning(false);
            setTimeout(() => navigate(`/scan?code=${urlMatch[1]}`), 300);
          } else {
            message.warning('非有效摄像头二维码，请重试');
          }
        },
        (errMsg: string) => {
          // 扫描错误回调 - 静默处理（正常扫码过程中的帧解析失败）
          if (errMsg?.includes('NotFound')) return; // 没扫到码，正常
          console.warn('[QR Scan]', errMsg);
        }
      );
    } catch (err: any) {
      console.error('[QR Scan Error]', err);
      setScanning(false);

      // 分类错误信息
      const msg = err?.message || err?.toString() || '';
      if (msg.includes('NotAllowed') || msg.includes('Permission')) {
        setErrorMsg('摄像头权限被拒绝。请在浏览器设置中允许本站使用摄像头。');
      } else if (msg.includes('NotFound') || msg.includes('device')) {
        setErrorMsg('未检测到摄像头设备。请确认手机有后置摄像头。');
      } else if (msg.includes('NotReadable') || msg.includes('in use')) {
        setErrorMsg('摄像头被其他应用占用，请关闭其他使用摄像头的应用后重试。');
      } else {
        setErrorMsg(`初始化失败: ${msg}`);
      }
      setError(true);
    }
  };

  const stopScan = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
      } catch {}
    }
    setScanning(false);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
            返回
          </Button>
          <h2>
            <ScanOutlined /> 扫码识别
          </h2>
        </Space>
      </div>

      <Card style={{ maxWidth: 480, margin: '0 auto' }}>
        {error ? (
          <Result
            status="error"
            title="扫码启动失败"
            subTitle={errorMsg || '未知错误'}
            extra={
              <Button type="primary" size="large" onClick={startScan}>
                重试
              </Button>
            }
          />
        ) : (
          <>
            <div
              id="qr-reader"
              ref={mountRef}
              style={{
                width: '100%',
                maxWidth: 400,
                margin: '0 auto',
                borderRadius: 8,
                overflow: 'hidden',
                minHeight: scanning ? 'auto' : 120,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#f5f5f5',
              }}
            >
              {!scanning && (
                <div style={{ textAlign: 'center', color: '#999', padding: 24 }}>
                  <ScanOutlined style={{ fontSize: 48, marginBottom: 12, display: 'block' }} />
                  <Text type="secondary">点击下方按钮开始扫描</Text>
                </div>
              )}
            </div>

            <Divider />

            <div style={{ textAlign: 'center' }}>
              {!scanning ? (
                <Button type="primary" size="large" icon={<ScanOutlined />} onClick={startScan} block>
                  打开扫描器
                </Button>
              ) : (
                <Button size="large" danger onClick={stopScan} block>
                  停止扫描
                </Button>
              )}
            </div>
          </>
        )}

        <Divider />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', textAlign: 'center' }}>
          将二维码对准框内即可自动识别
          <br />
          <Text type="danger" style={{ fontSize: 11 }}>⚠ 请使用 HTTPS 或 localhost 访问，否则摄像头不可用</Text>
        </Text>
      </Card>
    </div>
  );
}
