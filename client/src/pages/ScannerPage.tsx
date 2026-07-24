import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, Button, Result, Space, Typography, Divider, message } from 'antd';
import { ScanOutlined, ArrowLeftOutlined, CameraOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

export default function ScannerPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'idle' | 'scanning' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<any>(null);

  // 清理
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  const stopScanRef = useRef<() => Promise<void>>(async () => {});

  const startScan = useCallback(async () => {
    setErrorMsg('');
    setStatus('scanning');
  }, []);

  // 等 status='scanning' + container DOM 就位后，真正启动扫描
  useEffect(() => {
    if (status !== 'scanning' || !containerRef.current) return;

    let cancelled = false;

    const init = async () => {
      try {
        // 清除旧 scanner
        if (scannerRef.current) {
          await scannerRef.current.clear();
        }

        const { Html5QrcodeScanner } = await import('html5-qrcode');

        if (cancelled) return;

        const scanner = new Html5QrcodeScanner(
          'qr-reader',
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            rememberLastUsedCamera: false,
          },
          false
        );

        scannerRef.current = scanner;

        stopScanRef.current = async () => {
          try { await scanner.clear(); } catch {}
          scannerRef.current = null;
        };

        scanner.render(
          (decodedText: string) => {
            if (cancelled) return;
            const urlMatch = decodedText.match(/\/scan\?code=([\w-]+)/i);
            if (urlMatch) {
              message.success(`识别到摄像头: ${urlMatch[1]}`);
              scanner.clear().catch(() => {});
              scannerRef.current = null;
              setStatus('idle');
              setTimeout(() => navigate(`/scan?code=${urlMatch[1]}`), 300);
            } else {
              message.warning('非有效摄像头二维码，请重试');
            }
          },
          (errMsg: string) => {
            if (errMsg?.includes('NotFound')) return;
            console.warn('[QR Scan]', errMsg);
          }
        );
      } catch (err: any) {
        if (cancelled) return;
        console.error('[QR Scan Error]', err);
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
        setStatus('error');
      }
    };

    // requestAnimationFrame 确保 React 已把 DOM 渲染完
    const raf = requestAnimationFrame(() => {
      if (!cancelled) init();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [status, navigate]);

  const stopScan = useCallback(async () => {
    await stopScanRef.current();
    setStatus('idle');
  }, []);

  return (
    <div className="page-container">
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>返回</Button>
          <h2><ScanOutlined /> 扫码识别</h2>
        </Space>
      </div>

      <Card style={{ maxWidth: 480, margin: '0 auto' }}>
        {status === 'error' ? (
          <Result
            status="error"
            title="扫码启动失败"
            subTitle={errorMsg || '未知错误'}
            extra={<Button type="primary" size="large" onClick={startScan}>重试</Button>}
          />
        ) : (
          <>
            {status === 'idle' && (
              <div style={{
                textAlign: 'center', color: '#999', padding: '32px 24px',
                background: '#f5f5f5', borderRadius: 8, marginBottom: 16,
              }}>
                <CameraOutlined style={{ fontSize: 48, marginBottom: 12, display: 'block' }} />
                <Text type="secondary">点击下方按钮开始扫描</Text>
              </div>
            )}

            <div
              ref={containerRef}
              id="qr-reader"
              style={{
                width: '100%',
                maxWidth: 400,
                margin: status === 'scanning' ? '0 auto' : 0,
                borderRadius: 8,
                overflow: 'hidden',
                display: status === 'scanning' ? 'block' : 'none',
              }}
            />

            <Divider />

            <div style={{ textAlign: 'center' }}>
              {status !== 'scanning' ? (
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
