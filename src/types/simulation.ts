export type FruitType = 'Thanh long' | 'Xoài' | 'Chôm chôm';
export type QCStatus = 'Chưa kiểm tra' | 'Đạt' | 'Không đạt';

export interface FruitBox {
  id: string;
  qrCodeId: string;
  productName: FruitType;
  packingDate: string;
  weightKg: number;
  fruitCount: number;
  qcStatus: QCStatus;
  qcNotes?: string;
  labelPrinted: boolean;
  labelContent?: string;
  isPalletized: boolean;
  palletIndex?: number; // 0 to 11 (representing grid position on pallet: 2x3 grid, 2 layers = 12 boxes)
  positionX: number;
  positionY: number;
  positionZ: number;
  spawnTime: number;
  isClosed: boolean; // turns true at QC checkpoint
  isScaleConfirmed?: boolean; // confirmed on Step 2 HMI
}

export interface SimulationState {
  boxes: FruitBox[];
  spawnBox: (fruitType?: FruitType) => void;
  updateBoxPosition: (id: string, x: number, y: number, z: number) => void;
  confirmBoxScale: (id: string, fruitCount: number) => void;
  markQC: (id: string, status: 'Đạt' | 'Không đạt', notes?: string) => void;
  printLabel: (id: string, content: string) => void;
  palletizeBox: (id: string, palletIndex: number) => void;
  sealBox: (id: string) => void;
  removeBox: (id: string) => void;
  
  conveyorSpeed: number;
  setConveyorSpeed: (speed: number) => void;
  isRunning: boolean;
  toggleSimulation: () => void;
  
  // Step Tour Navigation
  activeStep: number; // 0 for full view, 1 to 5 for steps 1 to 5
  setActiveStep: (step: number) => void;
  
  // Auto spawn configuration
  isAutoSpawn: boolean;
  toggleAutoSpawn: () => void;
  autoSpawnRate: number; // boxes per minute
  setAutoSpawnRate: (rate: number) => void;
  currentFruitType: FruitType;
  setCurrentFruitType: (type: FruitType) => void;

  // Interactive QC Mode
  qcMode: 'auto' | 'manual';
  setQcMode: (mode: 'auto' | 'manual') => void;
  activeQCBoxId: string | null;
  setActiveQCBoxId: (id: string | null) => void;

  // Devices & Visual effects triggers
  activeSorters: Record<number, number>; // x -> timestamp
  triggerSorter: (x: number) => void;
  latestScan: FruitBox | null;
  setLatestScan: (box: FruitBox | null) => void;
  printerLaserActive: boolean;
  setPrinterLaserActive: (active: boolean) => void;

  // Pallet state
  palletBoxes: FruitBox[];
  completedPalletsCount: number;
  palletStartNo: number; // First index of boxes for HMI
  setPalletStartNo: (no: number) => void;
  clearPallet: () => void;

  // Hologram & Digital Twin Mode
  hologramMode: boolean;
  toggleHologramMode: () => void;

  // Data transmission lines
  dataTransmissions: { id: string; from: [number, number, number]; to: [number, number, number]; progress: number; color: string }[];
  triggerDataTransmission: (from: [number, number, number], to: [number, number, number], color?: string) => void;
  updateTransmissions: (delta: number) => void;

  // Traceability Card
  latestPalletizedBox: FruitBox | null;
  setLatestPalletizedBox: (box: FruitBox | null) => void;
  
  stats: {
    total: number;
    passed: number;
    failed: number;
    printed: number;
    palletized: number;
    thanhLong: number;
    xoai: number;
    chomChom: number;
  };
  incrementStat: (key: keyof SimulationState['stats']) => void;
  resetStats: () => void;

  processLogs: {
    id: string;
    time: string;
    text: string;
    type: 'info' | 'scale' | 'qc' | 'print' | 'cobot';
  }[];
  addLog: (text: string, type: 'info' | 'scale' | 'qc' | 'print' | 'cobot') => void;
}
