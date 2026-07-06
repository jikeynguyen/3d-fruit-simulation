import { useEffect, useState } from 'react';
import { useSimulationStore } from '../../store/simulationStore';
import {
  Play, Pause, Plus, Settings, RotateCcw,
  Camera, Activity, ShieldAlert, ShieldCheck, Truck
} from 'lucide-react';
import type { FruitType } from '../../types/simulation';

export function Dashboard() {
  const {
    spawnBox, isRunning, toggleSimulation,
    conveyorSpeed, setConveyorSpeed,
    isAutoSpawn, toggleAutoSpawn, autoSpawnRate, setAutoSpawnRate,
    currentFruitType, setCurrentFruitType,
    qcMode, setQcMode, activeQCBoxId, boxes, markQC,
    latestScan,
    palletBoxes, completedPalletsCount, clearPallet,
    stats, resetStats, processLogs,
    activeStep, setActiveStep,
    hologramMode, latestPalletizedBox
  } = useSimulationStore();

  // Handle auto spawn logic based on interval rate
  useEffect(() => {
    if (!isAutoSpawn || !isRunning) return;

    // spawn rate is in boxes per minute.
    const intervalTime = 60000 / autoSpawnRate;

    const timer = setInterval(() => {
      spawnBox();
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isAutoSpawn, isRunning, autoSpawnRate, spawnBox]);

  // Find the box currently waiting at QC checkpoint (X = 6.0) for manual intervention
  const activeQCBox = boxes.find(b => b.id === activeQCBoxId);

  const handleManualQC = (status: 'Đạt' | 'Không đạt', reason?: string) => {
    if (activeQCBoxId) {
      markQC(activeQCBoxId, status, reason);
      useSimulationStore.getState().triggerDataTransmission([7.0, 0.2, 0], [5.2, 0.8, -1.5], status === 'Đạt' ? '#22c55e' : '#ef4444');
      useSimulationStore.getState().setActiveQCBoxId(null);
    }
  };

  return (
    <div className="absolute top-0 left-0 w-full h-full p-4 pointer-events-none flex justify-between gap-4 font-sans select-none">

      {/* HMI Step Tour Navigation Stepper */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center bg-slate-950/85 border border-slate-800 p-1.5 rounded-full shadow-2xl backdrop-blur-md pointer-events-auto z-50">
        <button
          onClick={() => setActiveStep(0)}
          className={`px-3 py-1.5 text-[9px] uppercase tracking-wider rounded-full font-extrabold transition-all duration-200 cursor-pointer ${activeStep === 0
              ? 'bg-orange-600 text-white shadow-[0_0_8px_rgba(249,115,22,0.4)]'
              : 'text-slate-400 hover:text-slate-200'
            }`}
        >
          Toàn Cảnh
        </button>
        <div className="h-4 w-[1px] bg-slate-800 mx-2"></div>
        {[
          { num: 1, label: 'Chuẩn bị' },
          { num: 2, label: 'Cân & Nhập' },
          { num: 3, label: 'Kiểm soát QC' },
          { num: 4, label: 'Dán & In Tem' },
          { num: 5, label: 'Xếp Pallet' }
        ].map((step, index) => (
          <div key={step.num} className="flex items-center">
            {index > 0 && <span className="text-[9px] text-slate-700 mx-1.5 font-bold">➔</span>}
            <button
              onClick={() => setActiveStep(step.num)}
              className={`px-3 py-1.5 text-[9px] uppercase tracking-wider rounded-full font-extrabold transition-all duration-200 cursor-pointer whitespace-nowrap ${activeStep === step.num
                  ? 'bg-orange-600 text-white shadow-[0_0_8px_rgba(249,115,22,0.4)]'
                  : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              Bước {step.num}: {step.label}
            </button>
          </div>
        ))}
      </div>

      {/* 1. LEFT PANEL: SYSTEM CONTROLS & PRODUCTION STATS */}
      <div className="flex flex-col gap-3 w-72 shrink-0">

        {/* Main Controls */}
        <div className="bg-slate-950/85 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto shadow-2xl backdrop-blur-md">
          <h1 className="text-md font-bold mb-3 text-orange-500 flex items-center gap-2">
            <Settings size={18} /> VCTSoft Control Hub
          </h1>

          <div className="flex gap-2 mb-3">
            <button
              onClick={toggleSimulation}
              className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg text-sm font-semibold transition cursor-pointer ${isRunning
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                }`}
            >
              {isRunning ? <Pause size={15} /> : <Play size={15} />}
              {isRunning ? 'Tạm Dừng' : 'Bắt Đầu'}
            </button>

            <button
              onClick={() => spawnBox()}
              className="flex-1 flex items-center justify-center gap-1.5 bg-orange-600 hover:bg-orange-500 text-white p-2 rounded-lg text-sm font-semibold transition shadow-[0_0_12px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              <Plus size={15} /> Thả Hộp
            </button>
          </div>

          {/* Speed slider */}
          <div className="mb-3.5">
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>Tốc độ băng chuyền</span>
              <span className="text-orange-400 font-semibold">{conveyorSpeed.toFixed(1)}x</span>
            </div>
            <input
              type="range" min="0.5" max="3.0" step="0.5"
              value={conveyorSpeed}
              onChange={(e) => setConveyorSpeed(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
          </div>

          {/* Fruit selector */}
          <div className="mb-3.5">
            <label className="text-xs text-slate-400 block mb-1.5">Sản phẩm hiện tại</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              {(['Thanh long', 'Xoài', 'Chôm chôm'] as FruitType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setCurrentFruitType(type)}
                  className={`text-[10px] py-1.5 rounded-md font-bold transition cursor-pointer ${currentFruitType === type
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Spawner Config */}
          <div className="border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-slate-400 font-medium">Tự động thả hộp</label>
              <button
                onClick={toggleAutoSpawn}
                className={`px-2 py-0.5 text-[10px] rounded font-extrabold transition cursor-pointer ${isAutoSpawn
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700/50 hover:bg-slate-700'
                  }`}
              >
                {isAutoSpawn ? 'BẬT' : 'TẮT'}
              </button>
            </div>

            {isAutoSpawn && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                  <span>5 hộp/phút</span>
                  <span className="text-emerald-400 font-bold">{autoSpawnRate}/phút</span>
                  <span>40 hộp/phút</span>
                </div>
                <input
                  type="range" min="5" max="40" step="5"
                  value={autoSpawnRate}
                  onChange={(e) => setAutoSpawnRate(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Hologram X-Ray Toggle (Sáng kiến 2) */}
          <div className="border-t border-slate-800/80 pt-3 mt-3">
            <button
              onClick={() => useSimulationStore.getState().toggleHologramMode()}
              className={`w-full py-2 rounded-lg text-[9px] font-extrabold tracking-widest transition cursor-pointer flex items-center justify-center gap-1.5 uppercase ${hologramMode
                  ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-slate-200'
                }`}
            >
              <span>{hologramMode ? '⚡ TẮT KIẾN TRÚC HOLOGRAM' : '⚡ X-RAY KIẾN TRÚC SỐ'}</span>
            </button>
          </div>
        </div>

        {/* VCTSoft System Integration & Protocol Gateway */}
        <div className="bg-slate-950/85 text-slate-100 p-3.5 rounded-xl border border-slate-800 pointer-events-auto shadow-2xl backdrop-blur-md">
          <h2 className="text-[10px] font-bold text-orange-500 uppercase tracking-widest flex items-center justify-between mb-2">
            <span>⚙️ VCTSoft Integration Hub</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></div> GATEWAY ACTIVE
            </span>
          </h2>

          <div className="space-y-2 text-[9px] font-mono">
            {/* COM Port Readout */}
            <div className="bg-slate-900/80 p-1.5 rounded border border-slate-800">
              <div className="flex justify-between items-center text-slate-400 font-semibold mb-1 text-[8px]">
                <span>🔌 CÂN ĐIỆN TỬ (COM1 RS-232)</span>
                <span className="text-blue-400 font-bold">CONNECTED</span>
              </div>
              <div className="text-emerald-400 bg-black/60 p-1 rounded text-[8px] font-mono truncate">
                {latestScan && latestScan.positionX >= 3.0 && latestScan.positionX <= 4.0
                  ? `[RX] > ST,GS,+00${latestScan.weightKg.toFixed(1)}kg\r\n`
                  : `[RX] > ST,GS,+0000.0kg\r\n`}
              </div>
            </div>

            {/* Modbus PLC Readout */}
            <div className="bg-slate-900/80 p-1.5 rounded border border-slate-800">
              <div className="flex justify-between items-center text-slate-400 font-semibold mb-1 text-[8px]">
                <span>⚡ PLC MODBUS TCP (Port 502)</span>
                <span className="text-blue-400 font-bold">ACTIVE</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[7px] text-slate-300">
                <div>Reg 40001 (Cân): <span className="text-emerald-400 font-bold">{latestScan ? Math.round(latestScan.weightKg * 10) : 0}</span></div>
                <div>Reg 40002 (Trái): <span className="text-emerald-400 font-bold">{latestScan ? latestScan.fruitCount : 0}</span></div>
                <div>Reg 40003 (QC): <span className="text-emerald-400 font-bold">{latestScan && latestScan.qcStatus === 'Đạt' ? '1 (Pass)' : latestScan && latestScan.qcStatus === 'Không đạt' ? '2 (Fail)' : '0'}</span></div>
                <div>Reg 40004 (Gạt): <span className="text-amber-400 font-bold">{latestScan && latestScan.qcStatus === 'Không đạt' ? '1 (Active)' : '0'}</span></div>
              </div>
            </div>

            {/* Printer TCP command */}
            <div className="bg-slate-900/80 p-1.5 rounded border border-slate-800">
              <div className="flex justify-between items-center text-slate-400 font-semibold mb-1 text-[8px]">
                <span>🖨️ MÁY IN PHUN (TCP IP 9100)</span>
                <span className="text-emerald-400 font-bold font-mono">READY</span>
              </div>
              <div className="text-amber-400 bg-black/60 p-1 rounded text-[7px] font-mono truncate">
                {latestScan && latestScan.labelPrinted
                  ? `[TX] ^XA^FO50,50^A0N,20^FDQR:${latestScan.qrCodeId}^FS^XZ`
                  : `[TX] Idle - Waiting box at printer...`}
              </div>
            </div>

            {/* VCTSoft Database upload JSON */}
            <div className="bg-slate-900/80 p-1.5 rounded border border-slate-800">
              <div className="flex justify-between items-center text-slate-400 font-semibold mb-1 text-[8px]">
                <span>☁️ ERP DATABASE (API JSON SYNC)</span>
                <span className="text-purple-400 font-bold">POST SYNC</span>
              </div>
              <pre className="bg-black/60 p-1 rounded text-[7px] text-purple-300 leading-tight font-mono overflow-x-auto whitespace-pre">
                {JSON.stringify({
                  api_event: latestScan ? (latestScan.isPalletized ? 'PALLETIZED' : latestScan.labelPrinted ? 'BOX_PRINTED' : 'WEIGHED') : 'STANDBY',
                  qr: latestScan ? latestScan.qrCodeId : 'Waiting...',
                  weight: latestScan ? latestScan.weightKg : 0.0,
                  qc: latestScan ? latestScan.qcStatus : 'Chưa kiểm tra',
                  erp_sync: true
                }, null, 2)}
              </pre>
            </div>
          </div>
        </div>

        {/* Live Counters */}
        <div className="bg-slate-950/85 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto shadow-2xl backdrop-blur-md">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sản lượng hệ thống</h2>
            <button
              onClick={resetStats}
              title="Reset Thống kê"
              className="text-slate-400 hover:text-red-400 transition cursor-pointer p-1 rounded hover:bg-slate-800"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400 text-[8px] uppercase">Tổng thùng</div>
              <div className="text-lg font-bold text-slate-200">{stats.total}</div>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <div className="text-slate-400 text-[8px] uppercase">Đã Pallet</div>
              <div className="text-lg font-bold text-amber-500">{stats.palletized}</div>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 border-l-2 border-l-emerald-500">
              <div className="text-emerald-500 text-[8px] uppercase font-bold">QC Đạt</div>
              <div className="text-lg font-bold text-emerald-400">{stats.passed}</div>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 border-l-2 border-l-rose-500">
              <div className="text-rose-500 text-[8px] uppercase font-bold">QC Huỷ</div>
              <div className="text-lg font-bold text-rose-400">{stats.failed}</div>
            </div>
          </div>

          <div className="mt-3 border-t border-slate-800/80 pt-2.5">
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>Thanh long: <b>{stats.thanhLong}</b></span>
              <span>Xoài: <b>{stats.xoai}</b></span>
              <span>Chôm chôm: <b>{stats.chomChom}</b></span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. RIGHT PANEL: STATION HMI TERMINALS */}
      <div className="flex flex-col gap-3 w-80 shrink-0 items-end">

        {/* Camera Vision or Topology Map Card (Sáng kiến 2) */}
        <div className="bg-slate-950/85 text-slate-100 p-0 rounded-xl border border-slate-800 pointer-events-auto w-full shadow-2xl backdrop-blur-md overflow-hidden">
          {hologramMode ? (
            /* Topology Map */
            <div className="flex flex-col animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-cyan-950/50 px-3 py-2 flex justify-between items-center border-b border-cyan-800/40">
                <h2 className="text-[10px] font-bold text-cyan-400 flex items-center gap-1.5 uppercase tracking-wider font-mono">
                  🌐 VCTSoft Digital Twin Topology
                </h2>
                <span className="text-[8px] bg-cyan-950 text-cyan-400 border border-cyan-500/40 px-1 py-0.5 rounded font-extrabold uppercase animate-pulse">X-RAY ONLINE</span>
              </div>
              <div className="p-3 bg-slate-950/95 font-mono text-[9px] space-y-2">
                <div className="text-[8px] text-cyan-500 font-bold mb-1 uppercase tracking-wide">Protocol Gateway Status:</div>
                
                {/* Visual nodes */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center p-1 bg-cyan-950/20 border border-cyan-800/30 rounded">
                    <span className="text-cyan-400 font-bold">1. COM1 (RS-232)</span>
                    <span className="text-slate-400">⚖️ Scale ➔ VCTEdge</span>
                    <span className="text-emerald-400 text-[8px] animate-pulse">● TX/RX</span>
                  </div>
                  <div className="flex justify-between items-center p-1 bg-cyan-950/20 border border-cyan-800/30 rounded">
                    <span className="text-cyan-400 font-bold">2. Port 502 Modbus</span>
                    <span className="text-slate-400">🤖 PLC Sorters ➔ VCTEdge</span>
                    <span className="text-emerald-400 text-[8px] animate-pulse">● POLLING</span>
                  </div>
                  <div className="flex justify-between items-center p-1 bg-cyan-950/20 border border-cyan-800/30 rounded">
                    <span className="text-cyan-400 font-bold">3. Port 9100 TCP</span>
                    <span className="text-slate-400">🖨️ Inkjet ➔ VCTEdge</span>
                    <span className="text-purple-400 text-[8px] animate-pulse">⚡ SENDING</span>
                  </div>
                  <div className="flex justify-between items-center p-1 bg-cyan-950/20 border border-cyan-800/30 rounded">
                    <span className="text-cyan-400 font-bold">4. REST Webhook</span>
                    <span className="text-slate-400">☁️ Cloud SQL ➔ VCTEdge</span>
                    <span className="text-emerald-400 text-[8px] animate-pulse">● SYNCED</span>
                  </div>
                </div>

                {/* Live hex packet sniffer (Upgrade 4) */}
                <div className="text-[8px] text-cyan-500 font-bold mt-2 mb-1 uppercase tracking-wide">Live Packet Sniffer Log:</div>
                <HoloTerminal />

                <div className="mt-2 text-[8px] text-slate-500 border-t border-slate-800/85 pt-2 text-center">
                  VCTSoft Core Software Engine v4.2.1
                </div>
              </div>
            </div>
          ) : (
            /* Standard Camera Vision */
            <div className="flex flex-col">
              <div className="bg-slate-900/80 px-3 py-2 flex justify-between items-center border-b border-slate-800">
                <h2 className="text-[10px] font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <Camera size={14} className="text-orange-500 animate-pulse" /> Camera Giám Sát AI - Cam 3
                </h2>
                <span className="text-[9px] text-rose-400 font-mono flex items-center gap-1"><div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></div> LIVE REC</span>
              </div>

              <div className="relative w-full h-40 bg-slate-950 flex items-center justify-center p-3 font-mono">
                {latestScan ? (
                  <div className="relative w-full h-full flex flex-col items-center justify-center border border-dashed border-orange-500/30 rounded-lg overflow-hidden bg-slate-900/40 p-2 text-xs">
                    {/* AI Laser Scan Lines */}
                    <div className="absolute inset-0 border border-emerald-500/30 rounded-lg pointer-events-none"></div>
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-500"></div>
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-500"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-500"></div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-500"></div>
                    <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-red-500/45 animate-bounce"></div>

                    <div className="w-full space-y-1 z-10 bg-slate-950/80 p-2 rounded border border-slate-800 text-[10px]">
                      <div className="flex justify-between"><span className="text-slate-400">QR ID:</span> <span className="text-orange-400 font-bold">{latestScan.qrCodeId}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Sản phẩm:</span> <span className="text-slate-200">{latestScan.productName}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Khối lượng:</span> <span className="text-slate-200">{latestScan.weightKg} kg</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Số trái:</span> <span className="text-slate-200">{latestScan.fruitCount} trái</span></div>
                      <div className="flex justify-between items-center pt-1 border-t border-slate-800 mt-1">
                        <span className="text-slate-400">Trạng thái QC:</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${latestScan.qcStatus === 'Đạt' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' :
                            latestScan.qcStatus === 'Không đạt' ? 'bg-rose-950 text-rose-400 border border-rose-500/30' : 'bg-amber-950 text-amber-400'
                          }`}>
                          {latestScan.qcStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-slate-600 text-xs font-mono text-center animate-pulse">Đang chờ hộp nông sản đi vào cảm biến...</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Trạm cân & Nhập liệu HMI Overlay Panel */}
        {qcMode === 'manual' && boxes.find(b => b.positionX >= 3.0 && b.positionX <= 4.0 && !b.isScaleConfirmed && !b.isPalletized) && (() => {
          const activeScaleBox = boxes.find(b => b.positionX >= 3.0 && b.positionX <= 4.0 && !b.isScaleConfirmed && !b.isPalletized);
          if (!activeScaleBox) return null;
          return (
            <div className="bg-slate-950/85 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto w-full shadow-2xl backdrop-blur-md animate-in slide-in-from-top-2 duration-300">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  ⚖️ Trạm Cân & Nhập Liệu
                </h2>
                <span className="text-[8px] bg-blue-950 text-blue-400 border border-blue-500/30 px-1 py-0.5 rounded font-extrabold uppercase animate-pulse">Chờ xác nhận</span>
              </div>

              <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs">
                <div className="text-orange-400 font-bold mb-2 flex items-center gap-1">
                  ⚠️ NHẬP THÔNG SỐ & XÁC NHẬN CÂN
                </div>

                <table className="w-full text-[10px] mb-3 text-slate-300 font-mono">
                  <tbody>
                    <tr><td className="py-0.5 text-slate-400">Mã QR:</td><td className="py-0.5 text-right font-bold text-slate-200">{activeScaleBox.qrCodeId}</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Sản phẩm:</td><td className="py-0.5 text-right text-slate-200">{activeScaleBox.productName}</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Khối lượng:</td><td className="py-0.5 text-right text-emerald-400 font-bold">{activeScaleBox.weightKg.toFixed(2)} kg</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Số trái:</td><td className="py-0.5 text-right text-slate-200">{activeScaleBox.fruitCount} trái</td></tr>
                  </tbody>
                </table>

                {/* Confirm button */}
                <button
                  onClick={() => {
                    useSimulationStore.getState().confirmBoxScale(activeScaleBox.id, activeScaleBox.fruitCount);
                    useSimulationStore.getState().addLog(
                      `[HMI CÂN] Xác nhận thông số hộp ${activeScaleBox.qrCodeId}: ${activeScaleBox.weightKg} kg, ${activeScaleBox.fruitCount} trái. Chuyển sang QC.`,
                      'scale'
                    );
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 rounded text-[10px] cursor-pointer shadow-[0_0_8px_rgba(59,130,246,0.3)] transition font-mono uppercase tracking-wider"
                >
                  XÁC NHẬN CÂN NẶNG
                </button>
              </div>
            </div>
          );
        })()}

        {/* QC HMI Interactive Terminal */}
        <div className="bg-slate-950/85 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto w-full shadow-2xl backdrop-blur-md">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-500" /> Thiết bị kiểm tra QC
            </h2>
            <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 text-[9px] font-bold">
              <button
                onClick={() => setQcMode('auto')}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${qcMode === 'auto' ? 'bg-slate-800 text-slate-100' : 'text-slate-500'}`}
              >
                Tự động
              </button>
              <button
                onClick={() => setQcMode('manual')}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${qcMode === 'manual' ? 'bg-slate-800 text-slate-100' : 'text-slate-500'}`}
              >
                Thủ công
              </button>
            </div>
          </div>

          {qcMode === 'manual' ? (
            activeQCBox ? (
              <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs animate-pulse">
                <div className="text-orange-400 font-bold mb-2 flex items-center gap-1">
                  <ShieldAlert size={14} className="text-amber-500 animate-bounce" /> ⚠️ CHỜ THAO TÁC QC HMI
                </div>

                <table className="w-full text-[10px] mb-3 text-slate-300">
                  <tbody>
                    <tr><td className="py-0.5 text-slate-400">Mã QR:</td><td className="py-0.5 font-mono text-right">{activeQCBox.qrCodeId}</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Sản phẩm:</td><td className="py-0.5 text-right font-bold text-slate-200">{activeQCBox.productName}</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Trọng lượng:</td><td className="py-0.5 text-right text-slate-200">{activeQCBox.weightKg} kg</td></tr>
                    <tr><td className="py-0.5 text-slate-400">Số trái đếm:</td><td className="py-0.5 text-right text-slate-200">{activeQCBox.fruitCount} trái</td></tr>
                  </tbody>
                </table>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleManualQC('Đạt')}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded text-[10px] cursor-pointer shadow-[0_0_8px_rgba(16,185,129,0.3)] transition"
                  >
                    XÁC NHẬN ĐẠT
                  </button>
                  <button
                    onClick={() => handleManualQC('Không đạt', 'Trái bị dập hỏng')}
                    className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-1.5 rounded text-[10px] cursor-pointer shadow-[0_0_8px_rgba(239,68,68,0.3)] transition"
                  >
                    KHÔNG ĐẠT (HỦY)
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/40 p-4 rounded-lg border border-slate-800/50 text-[10px] text-slate-500 text-center">
                Màn hình HMI sẵn sàng. Thùng hàng đi vào trạm QC sẽ dừng lại chờ bạn bấm nút phê duyệt.
              </div>
            )
          ) : (
            <div className="bg-slate-900/40 p-4 rounded-lg border border-slate-800/50 text-[10px] text-slate-400">
              <div className="text-emerald-400 font-bold mb-1 flex items-center gap-1.5">
                <ShieldCheck size={13} /> CHẾ ĐỘ TỰ ĐỘNG KÍCH HOẠT
              </div>
              Thùng nông sản đi qua trạm QC sẽ tự động phân tích và ra quyết định (Tỉ lệ đạt tiêu chuẩn: 90%).
            </div>
          )}
        </div>

        {/* Pallet HMI Monitor Terminal (Step 5) */}
        <div className="bg-slate-950/85 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto w-full shadow-2xl backdrop-blur-md">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Truck size={15} className="text-amber-500" /> HMI Xếp Pallet (Cobot)
            </h2>
            <button
              onClick={clearPallet}
              className="text-[9px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 hover:text-red-400 hover:border-red-950 transition cursor-pointer"
            >
              Dọn Pallet
            </button>
          </div>

          <div className="flex justify-between items-center bg-slate-900/60 p-2 rounded-lg border border-slate-800 mb-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[9px] uppercase">Pallet hiện tại</span>
              <span className="font-bold text-slate-200">Pallet #{completedPalletsCount + 1}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[9px] uppercase">Xếp thùng</span>
              <span className="font-extrabold text-orange-400 text-md">{palletBoxes.length} / 12</span>
            </div>
          </div>

          {/* 3D Pallet stacking loading map layout (2x3 grid, up to 2 layers) */}
          <div className="space-y-1.5">
            <span className="text-[9px] text-slate-400 uppercase block tracking-wider font-semibold">Sơ đồ Loading Map (Thực tế xếp)</span>
            <div className="grid grid-cols-2 gap-2 text-[9px] font-mono">
              {[0, 1].map((layer) => (
                <div key={layer} className="bg-slate-900 p-2 rounded border border-slate-800">
                  <div className="text-slate-500 text-[8px] uppercase mb-1 font-bold">Lớp #{layer + 1}</div>
                  <div className="grid grid-cols-3 gap-1">
                    {[0, 1, 2].map((row) => (
                      <div key={row} className="flex gap-1">
                        {[0, 1].map((col) => {
                          const idx = layer * 6 + row * 2 + col;
                          const isOccupied = palletBoxes.length > idx;
                          return (
                            <div
                              key={col}
                              title={`Vị trí: Lớp ${layer + 1}, Ô [${row}, ${col}]`}
                              className={`w-3.5 h-3.5 rounded-sm transition ${isOccupied
                                  ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.5)] border border-amber-400'
                                  : 'bg-slate-950 border border-slate-800'
                                }`}
                            ></div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM PANEL: LIVE INDUSTRIAL PROCESS LOG CONSOLE */}
      <div className="absolute bottom-4 left-4 right-4 h-40 bg-slate-950/90 text-slate-100 p-4 rounded-xl border border-slate-800 pointer-events-auto shadow-2xl backdrop-blur-md flex flex-col">
        <h2 className="text-xs font-bold text-slate-200 mb-2 flex items-center shrink-0 uppercase tracking-widest">
          <Activity className="w-4 h-4 mr-1.5 text-orange-500 animate-pulse" />
          VCTSoft Live Log Stream — Event Console
        </h2>

        <div className="flex-1 bg-slate-950 rounded-lg p-2.5 overflow-y-auto font-mono text-[10px] space-y-1.5 border border-slate-900 scrollbar-thin scrollbar-track-slate-950 scrollbar-thumb-slate-800">
          {processLogs.length === 0 ? (
            <div className="text-slate-600 text-center py-6 animate-pulse">Hệ thống đang hoạt động. Nhật ký sự kiện sẽ hiển thị tại đây...</div>
          ) : (
            processLogs.map((log) => (
              <div key={log.id} className={`flex items-start leading-relaxed border-b border-slate-900/30 pb-0.5 ${log.type === 'scale' ? 'text-blue-400' :
                  log.type === 'qc' ? (log.text.includes('KHÔNG ĐẠT') ? 'text-rose-400' : 'text-emerald-400') :
                    log.type === 'print' ? 'text-purple-400' :
                      log.type === 'cobot' ? 'text-amber-400 font-semibold' : 'text-slate-400'
                }`}>
                <span className="text-slate-500 mr-2.5 shrink-0">[{log.time}]</span>
                <span>{log.text}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 4. Sáng kiến 3: ERP Digital Traceability Card Overlay */}
      {latestPalletizedBox && (
        <div className="absolute bottom-48 right-4 w-80 bg-slate-950/95 text-slate-100 p-4 rounded-xl border-2 border-emerald-500/50 pointer-events-auto shadow-[0_0_20px_rgba(16,185,129,0.3)] backdrop-blur-md animate-in slide-in-from-right-4 duration-300 z-50">
          <div className="flex justify-between items-center mb-2 pb-1.5 border-b border-slate-800">
            <div className="flex items-center gap-1.5">
              <span className="text-emerald-400 text-sm">📋</span>
              <span className="text-[10px] font-bold text-slate-200 uppercase tracking-widest font-mono">Phiếu Hành Trình Số ERP</span>
            </div>
            <button
              onClick={() => useSimulationStore.getState().setLatestPalletizedBox(null)}
              className="text-[9px] text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5 text-[9px] font-mono">
            <div className="flex justify-between"><span className="text-slate-400">Mã QR Code:</span> <span className="text-orange-400 font-extrabold">{latestPalletizedBox.qrCodeId}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Sản phẩm:</span> <span className="text-slate-200 font-bold">{latestPalletizedBox.productName}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Số trái cây:</span> <span className="text-slate-200">{latestPalletizedBox.fruitCount} trái</span></div>
            
            <div className="border-t border-dashed border-slate-800 my-1 pt-1 text-[8px] space-y-0.5">
              <div className="text-emerald-400 font-semibold flex justify-between">
                <span>✓ COM1 RS-232:</span>
                <span>{latestPalletizedBox.weightKg.toFixed(3)} kg</span>
              </div>
              <div className="text-emerald-400 font-semibold flex justify-between">
                <span>✓ Modbus QC:</span>
                <span>Đạt (AI Sensor Cam 3)</span>
              </div>
              <div className="text-emerald-400 font-semibold flex justify-between">
                <span>✓ TCP Print:</span>
                <span>ZPL Packet Sent</span>
              </div>
              <div className="text-emerald-400 font-semibold flex justify-between">
                <span>✓ Cobot Location:</span>
                <span>Slot #{latestPalletizedBox.palletIndex !== undefined ? latestPalletizedBox.palletIndex + 1 : 1}</span>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-1.5 flex justify-between items-center bg-emerald-950/20 px-2 py-1 rounded border border-emerald-900/30">
              <span className="text-emerald-400 font-extrabold text-[8px] tracking-wider animate-pulse flex items-center gap-1">
                ● VCTSOFT SYNCED
              </span>
              <span className="text-[7px] text-slate-500">TX-{latestPalletizedBox.id.substring(0, 6).toUpperCase()}</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// 12. HoloTerminal network packet sniffer (Upgrade 4)
function HoloTerminal() {
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const rawOps = [
      'COM1 RX > 02 45 4e 51 03 (ENQ)',
      'COM1 TX < ST,GS,+0017.52kg\\r\\n',
      'MODBUS READ REG 40001 (WEIGHT) -> 17.52',
      'MODBUS READ REG 40002 (COUNT) -> 10',
      'MODBUS WRITE REG 40003 QC_PASS -> OK',
      'TCP TX > [ZPL PACKET: 112 bytes] -> Port 9100',
      'TCP RX < [PRINTER ACK: 06] (ACK)',
      'DB POST /api/v1/traceability -> 200 OK (38ms)',
      'SQL WRITE BATCH_DATA -> Row inserted successfully',
      'PLC COIL WRITE 00012 -> PISTON RETRACT'
    ];

    const interval = setInterval(() => {
      const randomOp = rawOps[Math.floor(Math.random() * rawOps.length)];
      const time = new Date().toLocaleTimeString();
      setLines(prev => [`[${time}] ${randomOp}`, ...prev].slice(0, 5));
    }, 950);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-black/90 p-2 rounded border border-cyan-900/60 text-[7px] text-cyan-400 font-mono h-24 overflow-y-auto space-y-0.5 select-none scrollbar-none text-left">
      {lines.length === 0 ? (
        <div className="text-cyan-700 animate-pulse text-center pt-8">INITIALIZING PACKET SNIFFER...</div>
      ) : (
        lines.map((l, i) => (
          <div key={i} className="truncate">
            <span className="text-cyan-600">●</span> {l}
          </div>
        ))
      )}
    </div>
  );
}
