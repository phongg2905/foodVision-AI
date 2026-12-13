import React, { Component, Suspense } from 'react';
import { Button, InlineAlert } from './index';

interface Props {
  children: React.ReactNode;
  resetKey: string;
  onBack?: () => void;
}

/** Failed chunks never trigger automatic reloads or replay a write operation. */
class FeatureErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(previous: Props) {
    if (previous.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }
  render() {
    if (this.state.failed) return (
      <InlineAlert tone="danger" title="Chưa mở được màn hình này" action={
        <div className="flex flex-wrap gap-2">
          {this.props.onBack && <Button variant="outline" onClick={this.props.onBack}>Quay lại</Button>}
          <Button onClick={() => window.location.reload()}>Tải lại ứng dụng</Button>
        </div>
      }>Kết nối có thể bị gián đoạn hoặc ứng dụng vừa được cập nhật. Kiểm tra kết nối rồi tải lại; nội dung chưa lưu cần được giữ lại trước khi rời trang.</InlineAlert>
    );
    return this.props.children;
  }
}

export function FeatureBoundary(props: Props) {
  return (
    <FeatureErrorBoundary {...props}>
      <Suspense fallback={<div role="status" className="flex min-h-[60vh] items-center justify-center rounded-card bg-canvas p-6 text-muted">Đang mở màn hình…</div>}>
        {props.children}
      </Suspense>
    </FeatureErrorBoundary>
  );
}
