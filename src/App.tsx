import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { ConveyorSystem } from './components/3d/ConveyorSystem';
import { Dashboard } from './components/ui/Dashboard';

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("Canvas Error Boundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-rose-450 font-mono z-50">
          <div className="text-3xl font-black mb-4">⚠️ LỖI KHỞI TẠO 3D</div>
          <div className="bg-slate-900 border border-rose-800/40 p-4 rounded text-xs text-left max-w-lg overflow-auto max-h-60 mb-6">
            {this.state.error?.toString()}
          </div>
          <div className="text-[10px] text-slate-400 max-w-md mb-6">
            Mẹo: Lỗi này thường xảy ra khi mô hình 3D (.fbx) tải về bị lỗi định dạng hoặc thiếu các hàm phụ trợ giải nén.
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-bold rounded text-xs transition-colors cursor-pointer"
          >
            TẢI LẠI TRANG
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  return (
    <div className="w-screen h-screen relative bg-[#0f172a]">
      <CanvasErrorBoundary>
        <Canvas camera={{ position: [10, 10, 14], fov: 45 }} shadows>
          <Suspense fallback={null}>
            <ConveyorSystem />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
      <Dashboard />
      <Loader />
    </div>
  );
}

export default App;
