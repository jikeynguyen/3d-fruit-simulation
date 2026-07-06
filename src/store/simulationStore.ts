import { create } from 'zustand';
import type { SimulationState, FruitBox } from '../types/simulation';

// Helper to format sequence number
const formatSeq = (num: number): string => {
  return num.toString().padStart(3, '0');
};

const mockProductData = {
  'Thanh long': { id: 'TL001', minW: 15, maxW: 20, minF: 8, maxF: 12 },
  'Xoài': { id: 'XM002', minW: 18, maxW: 25, minF: 6, maxF: 10 },
  'Chôm chôm': { id: 'CC003', minW: 12, maxW: 18, minF: 15, maxF: 25 }
};

export const useSimulationStore = create<SimulationState>((set) => ({
  boxes: [],
  spawnBox: (fruitType) => set((state) => {
    const type = fruitType || state.currentFruitType;
    const meta = mockProductData[type];
    
    const count = state.stats.total + 1;
    const qrCodeId = `${meta.id}-2026-${formatSeq(count)}`;
    
    // Random weight rounded to 1 decimal place
    const weight = parseFloat((Math.random() * (meta.maxW - meta.minW) + meta.minW).toFixed(1));
    // Random fruit count
    const fruitCount = Math.floor(Math.random() * (meta.maxF - meta.minF + 1) + meta.minF);
    
    const newBox: FruitBox = {
      id: Math.random().toString(36).substring(2, 11),
      qrCodeId,
      productName: type,
      packingDate: new Date().toISOString().slice(0, 10),
      weightKg: weight,
      fruitCount,
      qcStatus: 'Chưa kiểm tra',
      labelPrinted: false,
      isPalletized: false,
      positionX: 0,
      positionY: 0.25,
      positionZ: 0,
      spawnTime: Date.now(),
      isClosed: false
    };

    // Log the order receipt from ERP
    const logText = `[ERP] Nhận lệnh đóng gói: Hộp mã ${qrCodeId} đã được khởi tạo (${type})`;
    
    // Update stats counters
    const newStats = {
      ...state.stats,
      total: count,
      thanhLong: type === 'Thanh long' ? state.stats.thanhLong + 1 : state.stats.thanhLong,
      xoai: type === 'Xoài' ? state.stats.xoai + 1 : state.stats.xoai,
      chomChom: type === 'Chôm chôm' ? state.stats.chomChom + 1 : state.stats.chomChom,
    };

    // Add log
    const newLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: logText,
      type: 'info' as const
    };

    return {
      boxes: [...state.boxes, newBox],
      stats: newStats,
      processLogs: [newLog, ...state.processLogs].slice(0, 50)
    };
  }),

  updateBoxPosition: (id, x, y, z) => set((state) => ({
    boxes: state.boxes.map((b) => b.id === id ? { ...b, positionX: x, positionY: y, positionZ: z } : b)
  })),

  confirmBoxScale: (id, fruitCount) => set((state) => ({
    boxes: state.boxes.map((b) => b.id === id ? { ...b, fruitCount, isScaleConfirmed: true } : b)
  })),

  markQC: (id, status, notes) => set((state) => {
    
    const updatedBoxes = state.boxes.map((b) => {
      if (b.id === id) {
        return {
          ...b,
          qcStatus: status,
          qcNotes: notes || (status === 'Không đạt' ? 'Trái bị dập hỏng' : undefined)
        };
      }
      return b;
    });

    const box = state.boxes.find((b) => b.id === id);
    const shortId = box ? box.qrCodeId : id;
    const logText = status === 'Đạt' 
      ? `[QC] Thùng ${shortId}: ĐẠT tiêu chuẩn cảm quan.`
      : `[QC] Thùng ${shortId}: KHÔNG ĐẠT. Lý do: ${notes || 'Trái bị dập hỏng'}. Kích hoạt tay gạt đẩy vào thùng Huỷ.`;

    const newLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: logText,
      type: 'qc' as const
    };

    const newStats = {
      ...state.stats,
      passed: status === 'Đạt' ? state.stats.passed + 1 : state.stats.passed,
      failed: status === 'Không đạt' ? state.stats.failed + 1 : state.stats.failed,
    };

    return {
      boxes: updatedBoxes,
      stats: newStats,
      processLogs: [newLog, ...state.processLogs].slice(0, 50)
    };
  }),

  printLabel: (id, content) => set((state) => {
    const updatedBoxes = state.boxes.map((b) => 
      b.id === id ? { ...b, labelPrinted: true, labelContent: content } : b
    );

    const box = state.boxes.find((b) => b.id === id);
    const shortId = box ? box.qrCodeId : id;
    const logText = `[PRINTER] Đã in nhãn thùng ${shortId}: "${content}"`;

    const newLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: logText,
      type: 'print' as const
    };

    return {
      boxes: updatedBoxes,
      stats: { ...state.stats, printed: state.stats.printed + 1 },
      processLogs: [newLog, ...state.processLogs].slice(0, 50)
    };
  }),

  sealBox: (id) => set((state) => {
    const updatedBoxes = state.boxes.map((b) => 
      b.id === id ? { ...b, isClosed: true } : b
    );

    const box = state.boxes.find((b) => b.id === id);
    const shortId = box ? box.qrCodeId : id;
    const logText = `[MÁY DÁN KEO] Thùng ${shortId}: Đã đóng kín nắp và dán băng keo niêm phong.`;

    const newLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: logText,
      type: 'print' as const
    };

    return {
      boxes: updatedBoxes,
      processLogs: [newLog, ...state.processLogs].slice(0, 50)
    };
  }),

  palletizeBox: (id, palletIndex) => set((state) => {
    const box = state.boxes.find((b) => b.id === id);
    if (!box) return {};

    const palletizedBox = {
      ...box,
      isPalletized: true,
      palletIndex
    };

    const newPalletBoxes = [...state.palletBoxes, palletizedBox];
    const logText = `[COBOT] Robot xếp thùng ${box.qrCodeId} lên Pallet vị trí #${palletIndex + 1}`;
    
    const newLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: logText,
      type: 'cobot' as const
    };

    const nextStats = {
      ...state.stats,
      palletized: state.stats.palletized + 1
    };

    // Check if pallet is full (12 boxes capacity)
    if (newPalletBoxes.length >= 12) {
      const palletCount = state.completedPalletsCount + 1;
      const fullPalletLog = {
        id: Math.random().toString(),
        time: new Date().toLocaleTimeString(),
        text: `[COBOT] Pallet đã đầy (12 thùng)! Chụp ảnh lưu trữ hồ sơ và vận chuyển đi. Khởi tạo Pallet mới #${palletCount + 1}.`,
        type: 'cobot' as const
      };
      
      return {
        palletBoxes: [],
        completedPalletsCount: palletCount,
        boxes: state.boxes.filter((b) => b.id !== id), // remove this box from conveyor
        stats: nextStats,
        latestPalletizedBox: palletizedBox,
        processLogs: [fullPalletLog, newLog, ...state.processLogs].slice(0, 50)
      };
    }

    return {
      palletBoxes: newPalletBoxes,
      boxes: state.boxes.filter((b) => b.id !== id), // remove from active conveyor boxes
      stats: nextStats,
      latestPalletizedBox: palletizedBox,
      processLogs: [newLog, ...state.processLogs].slice(0, 50)
    };
  }),

  removeBox: (id) => set((state) => ({
    boxes: state.boxes.filter((b) => b.id !== id)
  })),

  conveyorSpeed: 1.5,
  setConveyorSpeed: (speed) => set({ conveyorSpeed: speed }),
  isRunning: true,
  toggleSimulation: () => set((state) => ({ isRunning: !state.isRunning })),
  
  activeStep: 0,
  setActiveStep: (step) => set({ activeStep: step }),
  
  isAutoSpawn: false,
  toggleAutoSpawn: () => set((state) => ({ isAutoSpawn: !state.isAutoSpawn })),
  autoSpawnRate: 15, // 15 boxes per minute
  setAutoSpawnRate: (rate) => set({ autoSpawnRate: rate }),
  currentFruitType: 'Thanh long',
  setCurrentFruitType: (type) => set({ currentFruitType: type }),

  qcMode: 'auto',
  setQcMode: (mode) => set({ qcMode: mode }),
  activeQCBoxId: null,
  setActiveQCBoxId: (id) => set({ activeQCBoxId: id }),

  activeSorters: {},
  triggerSorter: (x) => set((state) => ({ activeSorters: { ...state.activeSorters, [x]: Date.now() } })),
  latestScan: null,
  setLatestScan: (scan) => set({ latestScan: scan }),
  printerLaserActive: false,
  setPrinterLaserActive: (active) => set({ printerLaserActive: active }),

  palletBoxes: [],
  completedPalletsCount: 0,
  palletStartNo: 1,
  setPalletStartNo: (no) => set({ palletStartNo: no }),
  clearPallet: () => set((state) => {
    const clearLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: `[HỆ THỐNG] Đã làm trống Pallet hiện tại theo yêu cầu người dùng.`,
      type: 'info' as const
    };
    return {
      palletBoxes: [],
      processLogs: [clearLog, ...state.processLogs].slice(0, 50)
    };
  }),

  hologramMode: false,
  toggleHologramMode: () => set((state) => ({ hologramMode: !state.hologramMode })),

  dataTransmissions: [],
  triggerDataTransmission: (from, to, color = '#22c55e') => set((state) => ({
    dataTransmissions: [...state.dataTransmissions, { id: Math.random().toString(), from, to, progress: 0, color }]
  })),
  updateTransmissions: (delta) => set((state) => {
    const updated = state.dataTransmissions
      .map(t => ({ ...t, progress: t.progress + delta * 1.5 }))
      .filter(t => t.progress < 1.0);
    return { dataTransmissions: updated };
  }),

  latestPalletizedBox: null,
  setLatestPalletizedBox: (box) => set({ latestPalletizedBox: box }),

  stats: {
    total: 0,
    passed: 0,
    failed: 0,
    printed: 0,
    palletized: 0,
    thanhLong: 0,
    xoai: 0,
    chomChom: 0
  },
  incrementStat: (key) => set((state) => ({
    stats: { ...state.stats, [key]: state.stats[key] + 1 }
  })),
  resetStats: () => set((state) => {
    const resetLog = {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text: `[HỆ THỐNG] Đã đặt lại toàn bộ thống kê sản lượng về 0.`,
      type: 'info' as const
    };
    return {
      stats: {
        total: 0,
        passed: 0,
        failed: 0,
        printed: 0,
        palletized: 0,
        thanhLong: 0,
        xoai: 0,
        chomChom: 0
      },
      completedPalletsCount: 0,
      palletBoxes: [],
      processLogs: [resetLog, ...state.processLogs].slice(0, 50)
    };
  }),

  processLogs: [],
  addLog: (text, type) => set((state) => ({
    processLogs: [{
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text,
      type
    }, ...state.processLogs].slice(0, 50)
  })),
}));
