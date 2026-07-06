import { useRef, useState, useEffect, useMemo } from 'react';
import { Html, useAnimations, useFBX } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useSimulationStore } from '../../store/simulationStore';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

// 1. Industrial Workbench (Bàn thao tác thủ công)
export function Workbench({ position, width = 2.0, length = 1.8, color = "#475569" }: { position: [number, number, number], width?: number, length?: number, color?: string }) {
  return (
    <group position={position}>
      {/* Table Top (Wooden surface) */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[length, 0.08, width]} />
        <meshStandardMaterial color="#854d0e" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Table frame (Steel edge support) */}
      <mesh position={[0, -0.31, 0]}>
        <boxGeometry args={[length + 0.02, 0.05, width + 0.02]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* 4 Steel legs */}
      <mesh position={[-length / 2 + 0.1, -0.7, -width / 2 + 0.1]}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} />
      </mesh>
      <mesh position={[length / 2 - 0.1, -0.7, -width / 2 + 0.1]}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} />
      </mesh>
      <mesh position={[-length / 2 + 0.1, -0.7, width / 2 - 0.1]}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} />
      </mesh>
      <mesh position={[length / 2 - 0.1, -0.7, width / 2 - 0.1]}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} />
      </mesh>
    </group>
  );
}

// 2. Tabletop industrial weighing scale (Đặt trên bàn thao tác Bước 2)
export function LoadCell({ position }: { position: [number, number, number] }) {
  const boxes = useSimulationStore(state => state.boxes);
  const hologramMode = useSimulationStore(state => state.hologramMode);

  // Find box currently at the weighing station (X range: 3.0 to 4.0)
  const activeBox = boxes.find(b => b.positionX >= 3.0 && b.positionX <= 4.0 && !b.isPalletized);

  const [inputCount, setInputCount] = useState<number>(10);

  // Sync count when new box arrives
  useEffect(() => {
    if (activeBox) {
      setInputCount(activeBox.fruitCount);
    }
  }, [activeBox]);

  const handleConfirmScale = () => {
    if (activeBox) {
      // Confirm scale variables in store
      useSimulationStore.getState().confirmBoxScale(activeBox.id, inputCount);
      useSimulationStore.getState().triggerDataTransmission([3.5, 0.2, 0], [5.2, 0.8, -1.5], '#3b82f6');
      useSimulationStore.getState().addLog(
        `[HMI CÂN] Xác nhận thông số hộp ${activeBox.qrCodeId}: ${activeBox.weightKg} kg, ${inputCount} trái. Chuyển sang QC.`,
        'scale'
      );
    }
  };

  return (
    <group position={position}>
      {/* 1. Scale Body Casing (Thiết kế trắng sữa giống ảnh mẫu) - Bottom sits at Y = 0 */}
      <mesh position={[0, 0.09, 0]} castShadow>
        <boxGeometry args={[1.2, 0.18, 1.2]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} /> {/* white/cream plastic */}
      </mesh>

      {/* Sloped front face for Display & Keypad */}
      <group position={[0, 0.09, 0.58]} rotation={[-0.25, 0, 0]}>
        {/* Sloped plate */}
        <mesh>
          <boxGeometry args={[1.2, 0.12, 0.05]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
        </mesh>

        {/* Left Side: LCD display screen */}
        <mesh position={[-0.28, 0, 0.026]}>
          <planeGeometry args={[0.48, 0.09]} />
          <meshBasicMaterial color="#020617" />
        </mesh>
        <Html position={[-0.28, 0, 0.035]} center>
          <div className="text-[7px] text-cyan-400 font-mono font-bold select-none tracking-wider bg-black/80 px-1 rounded whitespace-nowrap">
            {activeBox ? `${activeBox.weightKg.toFixed(3)} kg` : "0.000 kg"}
          </div>
        </Html>

        {/* Right Side: Keypad (Orange / Blue grid representing buttons) */}
        <group position={[0.26, 0, 0.026]}>
          {/* Keypad backing */}
          <mesh>
            <planeGeometry args={[0.48, 0.08]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          {/* Key rows (simulate keys using small colored planes) */}
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 6 }).map((_, c) => {
              const kx = -0.2 + c * 0.08;
              const ky = 0.028 - r * 0.019;
              const isOrange = r === 3 && c === 0;
              const isBlue = c >= 4;
              const color = isOrange ? '#f97316' : isBlue ? '#2563eb' : '#fbbf24';
              return (
                <mesh key={`${r}-${c}`} position={[kx, ky, 0.002]}>
                  <planeGeometry args={[0.065, 0.014]} />
                  <meshBasicMaterial color={color} />
                </mesh>
              );
            })
          )}
        </group>
      </group>

      {/* Blue Platform Plate with Silver Metal Trim */}
      {/* Silver trim base */}
      <mesh position={[0, 0.19, 0]} castShadow>
        <boxGeometry args={[1.22, 0.03, 1.12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.95} roughness={0.1} />
      </mesh>
      {/* Blue cover */}
      <mesh position={[0, 0.205, 0]} castShadow>
        <boxGeometry args={[1.18, 0.01, 1.08]} />
        <meshStandardMaterial color="#0284c7" metalness={0.1} roughness={0.5} /> {/* blue top */}
      </mesh>

      {/* 2. Overhead QR Code Scanner with red laser projection */}
      <group position={[0, 0.9, 0.35]}>
        {/* Bracket support */}
        <mesh position={[0, -0.45, 0.1]}>
          <cylinderGeometry args={[0.02, 0.02, 0.9]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>
        {/* Scanner head */}
        <mesh position={[0, 0, 0]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.18, 0.18, 0.3]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
        {/* Red emitter lens */}
        <mesh position={[0, -0.05, -0.1]} rotation={[Math.PI / 2 + 0.4, 0, 0]}>
          <planeGeometry args={[0.14, 0.14]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        {/* Red projection laser cone pointing at the carton box */}
        {activeBox && (
          <mesh position={[0, -0.48, -0.2]} rotation={[0.4, 0, 0]}>
            <coneGeometry args={[0.32, 0.9, 16, 1, true]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.25} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 3. TALL Bracket-Mounted HMI Terminal Display (Raised to clear the box) */}
      <group position={[-0.45, 0.0, -0.55]} rotation={[0, 0.4, 0]}>
        {/* Tall support pipe stand */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.2]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {/* Joint */}
        <mesh position={[0, 1.2, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        {/* HMI Screen chassis */}
        <mesh position={[0, 1.4, 0]} rotation={[0.15, 0, 0]}>
          <boxGeometry args={[0.7, 0.48, 0.08]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.2} />
          <mesh position={[0, 0, 0.041]}>
            <planeGeometry args={[0.66, 0.44]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>

          {/* HMI Interactive Screen */}
          <Html position={[0, 0, 0.045]} transform distanceFactor={0.85} center>
            <div className="w-[180px] h-[120px] bg-slate-950 text-slate-100 p-2 font-mono flex flex-col justify-between border border-slate-800 rounded select-none pointer-events-auto">
              <div className="flex justify-between items-center border-b border-slate-800 pb-1">
                <span className="text-[7px] font-bold text-blue-400">VCTSoft HMI CÂN SẢN PHẨM</span>
                <span className="text-[6px] text-slate-500 font-sans">PORT 1</span>
              </div>

              {activeBox ? (
                <div className="space-y-1 my-1 text-[7px]">
                  <div>MÃ HỘP: <span className="text-orange-400 font-bold">{activeBox.qrCodeId}</span></div>
                  <div>SẢN PHẨM: <span className="text-slate-200 font-bold">{activeBox.productName.toUpperCase()}</span></div>
                  <div className="flex justify-between items-center">
                    <span>CÂN NẶNG:</span>
                    <span className="text-emerald-400 font-extrabold text-[8px] bg-black/60 px-1 py-0.5 rounded">{activeBox.weightKg.toFixed(2)} KG</span>
                  </div>
                  <div className="flex justify-between items-center gap-1">
                    <span>SỐ TRÁI:</span>
                    <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-0.5 rounded">
                      <button
                        onClick={() => setInputCount(prev => Math.max(1, prev - 1))}
                        className="w-3 h-3 bg-slate-850 hover:bg-slate-700 active:bg-slate-600 rounded text-[6px] font-bold flex items-center justify-center cursor-pointer text-slate-300"
                      >-</button>
                      <span className="w-4 text-center font-bold text-slate-100 text-[7px]">{inputCount}</span>
                      <button
                        onClick={() => setInputCount(prev => Math.min(50, prev + 1))}
                        className="w-3 h-3 bg-slate-850 hover:bg-slate-700 active:bg-slate-600 rounded text-[6px] font-bold flex items-center justify-center cursor-pointer text-slate-300"
                      >+</button>
                    </div>
                  </div>

                  {/* Action Confirm Button */}
                  <button
                    onClick={handleConfirmScale}
                    disabled={activeBox.isScaleConfirmed}
                    className={`w-full mt-1.5 py-1 text-center text-white rounded font-bold text-[7px] uppercase tracking-wider transition cursor-pointer ${activeBox.isScaleConfirmed
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 shadow-[0_0_8px_rgba(37,99,235,0.4)]'
                      }`}
                  >
                    {activeBox.isScaleConfirmed ? 'ĐÃ XÁC NHẬN CÂN' : 'XÁC NHẬN CÂN'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-600 text-[7px]">
                  <div className="animate-pulse mb-1">⏱️ ĐANG CHỜ HỘP ĐẾN...</div>
                  <div className="text-[6px] text-slate-700">Đưa thùng lên bàn cân để đọc dữ liệu.</div>
                </div>
              )}
            </div>
          </Html>
        </mesh>
      </group>

      {/* Sáng kiến 2: Hologram Modbus register viewer */}
      {hologramMode && (
        <Html position={[0.4, 0.7, -0.4]} transform distanceFactor={0.8} center>
          <div className="w-[140px] bg-cyan-950/90 text-cyan-400 border border-cyan-500 p-2 font-mono text-[6px] rounded shadow-[0_0_10px_rgba(6,182,212,0.4)] backdrop-blur-md pointer-events-none select-none animate-pulse">
            <div className="border-b border-cyan-850 pb-0.5 mb-1 font-bold text-center text-cyan-300">MODBUS REGISTERS</div>
            <div className="space-y-0.5 text-left">
              <div>REG_40001 (Scale_Kg): <span className="text-emerald-400 font-bold">{activeBox ? activeBox.weightKg.toFixed(3) : '0.000'}</span></div>
              <div>REG_40002 (Fruit_Qty): <span className="text-emerald-400 font-bold">{activeBox ? activeBox.fruitCount : '0'}</span></div>
              <div>REG_40005 (Scale_Ack): <span className="text-amber-400 font-bold">{activeBox?.isScaleConfirmed ? '1' : '0'}</span></div>
              <div className="border-t border-cyan-900 mt-1 pt-1 text-[5px] text-slate-400 flex justify-between">
                <span>COM1 BAUD:</span>
                <span>9600 8-N-1</span>
              </div>
            </div>
          </div>
        </Html>
      )}

      <Html position={[0, 1.45, 0]} center>
        <div className="bg-blue-900/90 text-blue-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] whitespace-nowrap">
          ⚖️ Trạm Cân & Nhập Liệu
        </div>
      </Html>
    </group>
  );
}

// 3. Tabletop QC Laser Scanner & Camera
export function QCScanner({ position }: { position: [number, number, number] }) {
  const latestScan = useSimulationStore((state) => state.latestScan);
  const scanBoxIdRef = useRef<string | null>(null);
  const [pulse, setPulse] = useState(false);

  useFrame(() => {
    if (latestScan && latestScan.positionX >= position[0] - 0.5 && latestScan.positionX <= position[0] + 0.5) {
      if (scanBoxIdRef.current !== latestScan.id) {
        scanBoxIdRef.current = latestScan.id;
        setPulse(true);
        setTimeout(() => setPulse(false), 800);
      }
    }
  });

  return (
    <group position={position}>
      {/* Side arch support columns */}
      <mesh position={[0, 1.4, -0.9]}>
        <boxGeometry args={[0.1, 2.8, 0.1]} />
        <meshStandardMaterial color="#475569" metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.4, 0.9]}>
        <boxGeometry args={[0.1, 2.8, 0.1]} />
        <meshStandardMaterial color="#475569" metalness={0.5} />
      </mesh>

      {/* Horizontal beam */}
      <mesh position={[0, 2.8, 0]}>
        <boxGeometry args={[0.3, 0.1, 1.9]} />
        <meshStandardMaterial color="#334155" metalness={0.7} />
      </mesh>

      {/* Camera Box */}
      <mesh position={[0, 2.45, 0]}>
        <boxGeometry args={[0.8, 0.5, 0.8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>

      {/* Lens pointing down */}
      <mesh position={[0, 2.15, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 0.2, 16]} />
        <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Scanner LED status */}
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.15]} />
        <meshStandardMaterial
          color={pulse ? '#ef4444' : '#22c55e'}
          emissive={pulse ? '#ef4444' : '#22c55e'}
          emissiveIntensity={pulse ? 1.5 : 0.6}
        />
      </mesh>

      {/* Scanning laser cone */}
      <mesh position={[0, 1.0, 0]}>
        <coneGeometry args={[0.8, 2.0, 16, 1, true]} />
        <meshBasicMaterial
          color={pulse ? '#f97316' : '#3b82f6'}
          transparent
          opacity={pulse ? 0.35 : 0.08}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Small desk HMI terminal model sitting on the right edge of Table 3 */}
      <group position={[-0.5, -0.05, 0.7]} rotation={[0, -0.4, 0]}>
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[0.25, 0.1, 0.25]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.3, 0.22, 0.05]} />
          <meshStandardMaterial color="#1e293b" />
          {/* Neon Screen glow */}
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.26, 0.18]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <Html position={[0, 0, 0.03]} center>
            <div className={`text-[6px] font-mono px-1 font-bold ${pulse ? 'text-orange-400 animate-pulse' : 'text-emerald-400'}`}>
              {pulse ? 'SCANNING' : 'QC PASS'}
            </div>
          </Html>
        </mesh>
      </group>

      {/* Sáng kiến 2: Hologram QC Modbus register viewer */}
      {useSimulationStore.getState().hologramMode && (
        <Html position={[0.4, 0.7, 0.4]} transform distanceFactor={0.8} center>
          <div className="w-[140px] bg-cyan-950/90 text-cyan-400 border border-cyan-500 p-2 font-mono text-[6px] rounded shadow-[0_0_10px_rgba(6,182,212,0.4)] backdrop-blur-md pointer-events-none select-none">
            <div className="border-b border-cyan-850 pb-0.5 mb-1 font-bold text-center text-cyan-300">QC SCANNER REGISTERS</div>
            <div className="space-y-0.5 text-left">
              <div>REG_40003 (QC_Status): <span className="text-emerald-400 font-bold">{latestScan ? (latestScan.qcStatus === 'Đạt' ? '1 (PASS)' : latestScan.qcStatus === 'Không đạt' ? '2 (FAIL)' : '0 (PENDING)') : '0'}</span></div>
              <div>REG_40004 (Sorter_Cmd): <span className="text-amber-400 font-bold">{latestScan?.qcStatus === 'Không đạt' ? '1 (TRIGGER)' : '0 (WAIT)'}</span></div>
              <div className="border-t border-cyan-900 mt-1 pt-1 text-[5px] text-slate-400 flex justify-between">
                <span>TCP PORT:</span>
                <span>502 (Modbus)</span>
              </div>
            </div>
          </div>
        </Html>
      )}

      <Html position={[0, 3.1, 0]} center>
        <div className="bg-slate-900/90 text-slate-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-slate-600 whitespace-nowrap">
          🔍 Kiểm soát QC
        </div>
      </Html>
    </group>
  );
}

// 4. Workbench Reject Sorter (Step 3 - pushes off the QC table)
export function RejectSorter({ position, label, color }: { position: [number, number, number], label: string, color: string }) {
  const armRef = useRef<THREE.Group>(null);
  const activeSorters = useSimulationStore((state) => state.activeSorters);

  useFrame(() => {
    if (!armRef.current) return;
    const triggerTime = activeSorters[position[0]];

    if (triggerTime && Date.now() - triggerTime < 600) {
      const elapsed = Date.now() - triggerTime;
      if (elapsed < 250) {
        armRef.current.position.z = THREE.MathUtils.lerp(armRef.current.position.z, -0.4, 0.55);
      } else {
        armRef.current.position.z = THREE.MathUtils.lerp(armRef.current.position.z, 1.2, 0.15);
      }
    } else {
      armRef.current.position.z = THREE.MathUtils.lerp(armRef.current.position.z, 1.2, 0.2);
    }
  });

  return (
    <group position={position}>
      {/* Sorter Cylinder Housing placed at Z = 1.6 (front edge of QC table) */}
      <mesh position={[0, 0.05, 1.5]}>
        <boxGeometry args={[0.4, 0.4, 0.6]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} />
      </mesh>

      {/* Moving Piston Arm */}
      <group ref={armRef} position={[0, 0.05, 1.2]}>
        {/* Shaft */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.8, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.95} />
        </mesh>
        {/* Pusher plate */}
        <mesh position={[0, 0, -0.9]}>
          <boxGeometry args={[0.8, 0.35, 0.06]} />
          <meshStandardMaterial color="#ef4444" metalness={0.3} />
        </mesh>
      </group>

      {/* Reject Bin container behind the QC table */}
      <mesh position={[0, -0.7, -1.8]}>
        <boxGeometry args={[1.2, 1.0, 1.4]} />
        <meshStandardMaterial color={color} transparent opacity={0.65} roughness={0.4} />
      </mesh>

      <Html position={[0, -0.1, -1.8]} center>
        <div className="bg-red-950/90 text-red-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)] whitespace-nowrap">
          📥 {label}
        </div>
      </Html>
    </group>
  );
}

// 5. Tape Sealer Machine (Máy dán nắp thùng - Trạm 4)
export function TapeSealer({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Main outer metal tunnel casing */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.5, 1.2, 2.3]} />
        <meshStandardMaterial color="#1e3a8a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Hollow tunnel path visualizer */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.52, 0.8, 1.9]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>

      {/* Steel roll guides inside sealer */}
      <mesh position={[-0.6, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
      <mesh position={[0.6, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>

      {/* Top Yellow tape roll dispenser */}
      <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.3, 16]} />
        <meshStandardMaterial color="#eab308" roughness={0.5} />
      </mesh>

      <Html position={[0, 0.85, 0]} center>
        <div className="bg-blue-900/90 text-blue-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.3)] whitespace-nowrap">
          📦 Máy Dán Băng Keo
        </div>
      </Html>
    </group>
  );
}

// 6. Inkjet Printer & Validation check scanner (Trạm 4 - on conveyor)
export function InkjetPrinter({ position }: { position: [number, number, number] }) {
  const printerLaserActive = useSimulationStore((state) => state.printerLaserActive);

  return (
    <group position={position}>
      {/* Side structural stands */}
      <mesh position={[0, 1.3, -1.3]}>
        <boxGeometry args={[0.1, 2.6, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 1.3, 1.3]}>
        <boxGeometry args={[0.1, 2.6, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <boxGeometry args={[0.18, 0.1, 2.6]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Inkjet nozzle printer head */}
      <mesh position={[0, 1.85, 0.8]}>
        <boxGeometry args={[0.4, 0.35, 0.35]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} />
      </mesh>
      <mesh position={[0, 1.6, 0.8]}>
        <cylinderGeometry args={[0.05, 0.03, 0.15]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} />
      </mesh>

      {/* Photo Camera scanner */}
      <mesh position={[0, 1.85, -0.8]}>
        <boxGeometry args={[0.3, 0.3, 0.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} />
      </mesh>
      <mesh position={[0, 1.6, -0.8]} rotation={[Math.PI / 6, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 0.15]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} />
      </mesh>

      {/* Nozzle printing laser spray */}
      {printerLaserActive && (
        <mesh position={[0, 0.8, 0.8]}>
          <boxGeometry args={[0.03, 1.5, 0.03]} />
          <meshBasicMaterial color="#a855f7" transparent opacity={0.8} />
        </mesh>
      )}

      {/* Sáng kiến 2: Hologram TCP printer print queue */}
      {useSimulationStore.getState().hologramMode && (
        <Html position={[0.4, 1.2, 0]} transform distanceFactor={0.8} center>
          <div className="w-[140px] bg-cyan-950/90 text-cyan-400 border border-cyan-500 p-2 font-mono text-[6px] rounded shadow-[0_0_10px_rgba(6,182,212,0.4)] backdrop-blur-md pointer-events-none select-none">
            <div className="border-b border-cyan-850 pb-0.5 mb-1 font-bold text-center text-cyan-300">TCP PRINTER (PORT 9100)</div>
            <div className="space-y-0.5 text-left">
              <div>STATUS: <span className={printerLaserActive ? "text-purple-400 font-bold" : "text-emerald-400 font-bold"}>{printerLaserActive ? "PRINTING..." : "STANDBY"}</span></div>
              <div className="truncate">ZPL_BUFFER: <span className="text-amber-400">^XA^FO50,50^A0N,20^FD</span></div>
              <div>PACKET_SZ: <span className="text-emerald-400 font-bold">112 bytes</span></div>
              <div className="border-t border-cyan-900 mt-1 pt-1 text-[5px] text-slate-400 flex justify-between">
                <span>NET INTERFACE:</span>
                <span>ETH0 (DHCP)</span>
              </div>
            </div>
          </div>
        </Html>
      )}

      <Html position={[0, 2.7, 0]} center>
        <div className="bg-slate-900/90 text-slate-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-slate-600 whitespace-nowrap">
          🖨️ In Tem Nhãn
        </div>
      </Html>
    </group>
  );
}

// 7. Wooden Pallet (Step 5)
export function Pallet({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Skids */}
      <mesh position={[0, -0.8, -1.0]}>
        <boxGeometry args={[2.0, 0.1, 0.15]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.8, 0]}>
        <boxGeometry args={[2.0, 0.1, 0.15]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.8, 1.0]}>
        <boxGeometry args={[2.0, 0.1, 0.15]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>

      {/* Support blocks */}
      <mesh position={[-0.9, -0.7, 0]}>
        <boxGeometry args={[0.15, 0.12, 2.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.7, 0]}>
        <boxGeometry args={[0.15, 0.12, 2.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>
      <mesh position={[0.9, -0.7, 0]}>
        <boxGeometry args={[0.15, 0.12, 2.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.9} />
      </mesh>

      {/* Top deck boards */}
      {[-1.0, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0].map((z, idx) => (
        <mesh key={idx} position={[0, -0.6, z]}>
          <boxGeometry args={[2.1, 0.08, 0.18]} />
          <meshStandardMaterial color="#d97706" roughness={0.8} />
        </mesh>
      ))}

      <Html position={[0, -1.0, 1.4]} center>
        <div className="bg-amber-950/90 text-amber-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-amber-600 shadow-[0_0_10px_rgba(217,119,6,0.3)] whitespace-nowrap">
          📦 Pallet Xuất Khẩu
        </div>
      </Html>
    </group>
  );
}

// 8. 65-Inch Loading Map TV Display (Bảng Tivi giám sát xuất hàng - Trạm 5)
export function TVScreen({ position }: { position: [number, number, number] }) {
  const palletBoxes = useSimulationStore(state => state.palletBoxes);
  const completedPalletsCount = useSimulationStore(state => state.completedPalletsCount);

  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      {/* Support stand pipe */}
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.6]} />
        <meshStandardMaterial color="#334155" metalness={0.7} />
      </mesh>

      {/* TV Casing Frame (65" Aspect Ratio 16:9) */}
      <mesh position={[0, 1.3, 0]}>
        <boxGeometry args={[2.0, 1.15, 0.08]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Screen panel */}
      <mesh position={[0, 1.3, 0.041]}>
        <planeGeometry args={[1.94, 1.09]} />
        <meshBasicMaterial color="#020617" />
      </mesh>

      {/* Screen Overlay Content */}
      <Html position={[0, 1.3, 0.05]} transform distanceFactor={1.5} center>
        <div className="w-[360px] h-[200px] bg-slate-950 text-slate-100 p-2 font-sans select-none flex flex-col justify-between border border-slate-800 rounded-sm">
          {/* Header */}
          <div className="flex justify-between items-center border-b border-slate-800 pb-1">
            <span className="text-[9px] font-bold text-orange-500 uppercase tracking-widest">VCTSoft Palletizing Monitor</span>
            <span className="text-[7px] text-emerald-400 bg-emerald-950/50 px-1 border border-emerald-500/20 rounded-sm">ONLINE</span>
          </div>

          {/* Grid Layout of Map */}
          <div className="grid grid-cols-2 gap-2 my-2">
            <div>
              <div className="text-[7px] text-slate-400 uppercase font-semibold mb-1">Pallet Loading Map</div>
              <div className="grid grid-cols-3 gap-0.5 bg-slate-900 p-1 rounded border border-slate-800">
                {Array.from({ length: 6 }).map((_, spotIdx) => {
                  const hasBottom = palletBoxes.length > (spotIdx * 2);
                  const hasTop = palletBoxes.length > (spotIdx * 2 + 1);
                  return (
                    <div key={spotIdx} className="bg-slate-950 p-1 rounded flex flex-col gap-0.5 border border-slate-800/50 text-[6px] text-center font-mono">
                      <div className={`w-full py-0.5 rounded-xs ${hasTop ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-600'}`}>T</div>
                      <div className={`w-full py-0.5 rounded-xs ${hasBottom ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-600'}`}>B</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div className="bg-slate-900 p-1.5 rounded border border-slate-800 text-[8px] space-y-1">
                <div className="flex justify-between"><span className="text-slate-400">Pallet hiện tại:</span><span className="font-bold text-slate-200"># {completedPalletsCount + 1}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Số lượng:</span><span className="font-bold text-orange-400">{palletBoxes.length} / 12 hộp</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Pallet đã hoàn tất:</span><span className="font-bold text-emerald-400">{completedPalletsCount}</span></div>
              </div>
              <div className="text-[7px] text-slate-500 italic text-center">
                Robot gắp thùng theo Loading Map tự động.
              </div>
            </div>
          </div>

          {/* Footer status bar */}
          <div className="bg-slate-900/60 text-[6px] px-1.5 py-0.5 rounded flex justify-between items-center text-slate-400 font-mono">
            <span>COBOT STATE: {palletBoxes.length === 11 ? 'LAST BOX PICKING' : palletBoxes.length >= 12 ? 'FULL LOADING' : 'WAITING BOX'}</span>
            <span>GRID MAP: 2x3x2</span>
          </div>
        </div>
      </Html>
    </group>
  );
}

// 9. Articulated Robotic Cobot Arm (Đặt tại Step 5)
export function RobotCobot({ position, targetBoxRef }: { position: [number, number, number], targetBoxRef: React.MutableRefObject<any> }) {
  const baseRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const forearmRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const boxes = useSimulationStore(state => state.boxes);
  const palletBoxes = useSimulationStore(state => state.palletBoxes);
  const palletizeBox = useSimulationStore(state => state.palletizeBox);

  const [animState, setAnimState] = useState<'idle' | 'pick' | 'lift' | 'place' | 'return'>('idle');
  const [activeBoxId, setActiveBoxId] = useState<string | null>(null);
  const animTimeRef = useRef(0);

  // Position of picking spot (conveyor end at X = 18.0, Z = 0)
  const pickPos = new THREE.Vector3(18.0, 0.25, 0);

  // Calculate target pallet placement coordinate
  const getPalletPos = (index: number) => {
    const col = index % 2;
    const row = Math.floor((index % 6) / 2);
    const layer = Math.floor(index / 6);

    // Pallet center is at [18.0, 0.0, -3.2]
    const targetX = 18.0 + (col * 0.9 - 0.45);
    const targetY = -0.56 + 0.08 + (layer * 0.42) + 0.21;
    const targetZ = -3.2 + (row * 0.8 - 0.8);

    return new THREE.Vector3(targetX, targetY, targetZ);
  };

  useFrame((_state, delta) => {
    // 1. Detect if box has reached picking station (X >= 18.0) and cobot is idle
    if (animState === 'idle') {
      const readyBox = boxes.find(b => b.qcStatus === 'Đạt' && b.positionX >= 18.0 && !b.isPalletized);
      if (readyBox) {
        setActiveBoxId(readyBox.id);
        setAnimState('pick');
        animTimeRef.current = 0;
      }
    }

    if (!baseRef.current || !shoulderRef.current || !forearmRef.current || !wristRef.current) return;

    let targetJoints = { baseRot: 0, shoulderRot: 0.2, forearmRot: 0.5, wristRot: 0 };
    const speed = 2.0;

    if (animState !== 'idle') {
      animTimeRef.current += delta * speed;
      const t = Math.min(animTimeRef.current, 1.0);

      let currentGoal = new THREE.Vector3();
      const currentBox = boxes.find(b => b.id === activeBoxId);

      if (animState === 'pick') {
        currentGoal.copy(pickPos);
        if (t >= 1.0) {
          if (currentBox) {
            targetBoxRef.current = currentBox.id;
          }
          setAnimState('lift');
          animTimeRef.current = 0;
        }
      } else if (animState === 'lift') {
        currentGoal.copy(pickPos);
        currentGoal.y += 1.5;
        if (t >= 1.0) {
          setAnimState('place');
          animTimeRef.current = 0;
        }
      } else if (animState === 'place') {
        const palletIndex = palletBoxes.length;
        const dest = getPalletPos(palletIndex);
        const waypoint = new THREE.Vector3(18.0, 1.6, -1.6);

        if (t < 0.5) {
          currentGoal.lerpVectors(new THREE.Vector3(18, 1.75, 0), waypoint, t * 2);
        } else {
          currentGoal.lerpVectors(waypoint, dest, (t - 0.5) * 2);
        }

        if (t >= 1.0) {
          if (activeBoxId) {
            palletizeBox(activeBoxId, palletIndex);
            useSimulationStore.getState().triggerDataTransmission([dest.x, dest.y, dest.z], [5.2, 0.8, -1.5], '#10b981');
          }
          targetBoxRef.current = null;
          setAnimState('return');
          animTimeRef.current = 0;
        }
      } else if (animState === 'return') {
        const dest = new THREE.Vector3(18.0, 1.2, -1.2);
        const palletIndex = Math.max(0, palletBoxes.length - 1);
        const start = getPalletPos(palletIndex);

        currentGoal.lerpVectors(start, dest, t);

        if (t >= 1.0) {
          setAnimState('idle');
          setActiveBoxId(null);
          animTimeRef.current = 0;
        }
      }

      // Kinematics calculations relative to base position
      const relX = currentGoal.x - position[0];
      const relY = currentGoal.y - (position[1] + 0.3);
      const relZ = currentGoal.z - position[2];

      targetJoints.baseRot = Math.atan2(relZ, relX);

      const dist2D = Math.sqrt(relX * relX + relZ * relZ);
      const l1 = 1.6;
      const l2 = 1.4;
      const d = Math.sqrt(dist2D * dist2D + relY * relY);

      if (d < l1 + l2 && d > 0.1) {
        const cosElbow = (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2);
        const elbowAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosElbow)));

        const alpha = Math.atan2(relY, dist2D);
        const cosBeta = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
        const beta = Math.acos(Math.max(-1, Math.min(1, cosBeta)));

        targetJoints.shoulderRot = -(alpha + beta) + Math.PI / 2;
        targetJoints.forearmRot = elbowAngle - 0.2;
      }
      targetJoints.wristRot = -targetJoints.shoulderRot - targetJoints.forearmRot;

      // Update the grabbed box position in store
      if (targetBoxRef.current) {
        useSimulationStore.getState().updateBoxPosition(
          targetBoxRef.current,
          currentGoal.x,
          currentGoal.y - 0.26, // touches carton top surface
          currentGoal.z
        );
      }

    } else {
      targetJoints = {
        baseRot: -Math.PI / 2,
        shoulderRot: 0.15,
        forearmRot: 0.6,
        wristRot: -0.75
      };
    }

    baseRef.current.rotation.y = THREE.MathUtils.lerp(baseRef.current.rotation.y, targetJoints.baseRot, 0.15);
    shoulderRef.current.rotation.z = THREE.MathUtils.lerp(shoulderRef.current.rotation.z, targetJoints.shoulderRot, 0.15);
    forearmRef.current.rotation.z = THREE.MathUtils.lerp(forearmRef.current.rotation.z, targetJoints.forearmRot, 0.15);
    wristRef.current.rotation.z = THREE.MathUtils.lerp(wristRef.current.rotation.z, targetJoints.wristRot, 0.15);
  });

  return (
    <group position={position}>
      {/* Base stand */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.4, 0.45, 0.4, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} />
      </mesh>

      {/* Rotating base ring */}
      <group ref={baseRef} position={[0, -0.3, 0]}>
        <mesh>
          <cylinderGeometry args={[0.35, 0.35, 0.2, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.3, 0.35, 0.45]} />
          <meshStandardMaterial color="#f97316" metalness={0.5} />
        </mesh>

        {/* Shoulder */}
        <group ref={shoulderRef} position={[0, 0.2, 0]}>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.08, 0.11, 1.6, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.4, 0.11]}>
            <boxGeometry args={[0.1, 0.4, 0.02]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>

          {/* Elbow Joint */}
          <group ref={forearmRef} position={[0, 1.6, 0]}>
            <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.3, 12]} />
              <meshStandardMaterial color="#475569" />
            </mesh>

            <mesh position={[0, 0.7, 0]}>
              <cylinderGeometry args={[0.07, 0.08, 1.4, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
            </mesh>

            {/* Wrist */}
            <group ref={wristRef} position={[0, 1.4, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.08, 0.08, 0.2, 12]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>

              <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.22, 0.12, 0.18, 12]} />
                <meshStandardMaterial color="#ef4444" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.3, 0]}>
                <cylinderGeometry args={[0.25, 0.25, 0.06, 12]} />
                <meshStandardMaterial color="#111" roughness={0.9} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Sáng kiến 2: Hologram Cobot coordinates */}
      {useSimulationStore.getState().hologramMode && (
        <Html position={[0, 1.8, 0]} transform distanceFactor={0.8} center>
          <div className="w-[140px] bg-cyan-950/90 text-cyan-400 border border-cyan-500 p-2 font-mono text-[6px] rounded shadow-[0_0_10px_rgba(6,182,212,0.4)] backdrop-blur-md pointer-events-none select-none">
            <div className="border-b border-cyan-850 pb-0.5 mb-1 font-bold text-center text-cyan-300">COBOT REGISTERS</div>
            <div className="space-y-0.5 text-left">
              <div>REG_40010 (Axis_J1): <span className="text-emerald-400 font-bold">18.00m</span></div>
              <div>REG_40011 (Axis_J2): <span className="text-emerald-400 font-bold">-0.25m</span></div>
              <div>REG_40012 (Axis_J3): <span className="text-emerald-400 font-bold">-1.40m</span></div>
              <div>REG_40015 (Grip_Solenoid): <span className="text-amber-400 font-bold">{targetBoxRef.current ? '1 (HOLD)' : '0 (RELEASE)'}</span></div>
              <div className="border-t border-cyan-900 mt-1 pt-1 text-[5px] text-slate-400 flex justify-between">
                <span>MODBUS SLAVE ID:</span>
                <span>4 (Cobot)</span>
              </div>
            </div>
          </div>
        </Html>
      )}

      <Html position={[0, 1.4, 0]} center>
        <div className="bg-orange-950/90 text-orange-200 font-bold px-2 py-0.5 rounded text-[8px] uppercase tracking-wider border border-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)] whitespace-nowrap">
          🤖 Cobot Stacker
        </div>
      </Html>
    </group>
  );
}

// 10. VCTSoft Edge Server Cabinet (Sáng kiến 4)
export function ServerCabinet({ position }: { position: [number, number, number] }) {
  const hologramMode = useSimulationStore(state => state.hologramMode);

  // LED blinking animation
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    const interval = setInterval(() => {
      setPulse(prev => !prev);
    }, 400);
    return () => clearInterval(interval);
  }, []);

  const cabinetColor = hologramMode ? '#06b6d4' : '#0f172a';
  const cabinetMaterial = hologramMode ? (
    <meshStandardMaterial color={cabinetColor} emissive={cabinetColor} emissiveIntensity={0.8} transparent opacity={0.3} wireframe />
  ) : (
    <meshStandardMaterial color={cabinetColor} metalness={0.8} roughness={0.2} />
  );

  return (
    <group position={position}>
      {/* Outer rack enclosure */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[0.8, 1.7, 0.8]} />
        {cabinetMaterial}
      </mesh>

      {/* Front glass door (semi-translucent in normal mode) */}
      {!hologramMode && (
        <mesh position={[0, 0.6, 0.402]}>
          <planeGeometry args={[0.72, 1.5]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.25} roughness={0.1} />
        </mesh>
      )}

      {/* Inside server drawers */}
      {Array.from({ length: 6 }).map((_, idx) => {
        const sy = -0.1 + idx * 0.25;
        return (
          <group key={idx} position={[0, sy, 0]}>
            {/* Server unit chassis */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.72, 0.16, 0.72]} />
              <meshStandardMaterial color={hologramMode ? '#0891b2' : '#334155'} metalness={0.9} />
            </mesh>
            {/* Blinking LEDs */}
            <mesh position={[-0.26, 0, 0.362]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshBasicMaterial color={pulse ? '#22c55e' : '#15803d'} />
            </mesh>
            <mesh position={[-0.2, 0, 0.362]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshBasicMaterial color={!pulse ? '#ef4444' : '#b91c1c'} />
            </mesh>
            <mesh position={[-0.14, 0, 0.362]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshBasicMaterial color={pulse ? '#eab308' : '#a16207'} />
            </mesh>

            {/* Cooling fan glowing rings */}
            <mesh position={[0.18, 0, 0.362]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.03, 0.05, 16]} />
              <meshBasicMaterial color="#06b6d4" />
            </mesh>
          </group>
        );
      })}

      {/* VCTSoft Branding header panel at the top */}
      <mesh position={[0, 1.35, 0.402]}>
        <planeGeometry args={[0.72, 0.18]} />
        <meshBasicMaterial color="#020617" />
      </mesh>
      <Html position={[0, 1.35, 0.41]} center transform distanceFactor={0.85}>
        <div className="bg-orange-600 text-slate-100 font-sans font-black px-1.5 py-0.5 rounded text-[8px] tracking-widest border border-orange-400 select-none shadow-[0_0_8px_rgba(249,115,22,0.4)] uppercase">
          VCTSoft Edge
        </div>
      </Html>

      {/* Hologram spinning globe core (Upgrade 1) */}
      {hologramMode && <HoloGlobe />}
    </group>
  );
}

// 11. HoloGlobe helper component (Upgrade 1)
function HoloGlobe() {
  const globeRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    if (globeRef.current) globeRef.current.rotation.y = elapsed * 0.8;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = elapsed * 1.2;
      ring1Ref.current.rotation.y = elapsed * 0.6;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -elapsed * 1.5;
      ring2Ref.current.rotation.z = elapsed * 0.8;
    }
  });

  return (
    <group ref={globeRef} position={[0, 1.75, 0]}>
      {/* Central spinning core */}
      <mesh>
        <octahedronGeometry args={[0.16, 1]} />
        <meshBasicMaterial color="#22d3ee" wireframe />
      </mesh>

      {/* Orbit ring 1 */}
      <mesh ref={ring1Ref}>
        <ringGeometry args={[0.24, 0.26, 32]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Orbit ring 2 */}
      <mesh ref={ring2Ref}>
        <ringGeometry args={[0.32, 0.34, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Floating tiny connection points */}
      {Array.from({ length: 4 }).map((_, i) => {
        const angle = (i * Math.PI) / 2;
        const radius = 0.36;
        return (
          <mesh key={i} position={[Math.cos(angle) * radius, Math.sin(angle) * 0.1, Math.sin(angle) * radius]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshBasicMaterial color="#06b6d4" />
          </mesh>
        );
      })}
    </group>
  );
}

// 12. Mixamo FBX Worker Operator (Bước 2 / Bước 3 Nhân viên vận hành)
export function Worker({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  const mixerRootRef = useRef<THREE.Group>(null);

  // Load Mixamo FBX from public/Typing.fbx
  const fbx = useFBX('./Typing.fbx');

  // Clone object so we can render multiple workers independently without scene tree conflicts
  // Using SkeletonUtils.clone is CRITICAL for rigged meshes to copy bones and skin bindings properly
  const cloned = useMemo(() => {
    if (!fbx) return null;
    const clone = SkeletonUtils.clone(fbx);

    // Reset local scale to identity matrix so scale is controlled strictly by parent group
    clone.scale.set(1, 1, 1);

    // Ensure shadows work for the imported meshes
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [fbx]);

  // Bind animation mixer to the inner group ref (mixerRootRef) instead of the outer group
  const { actions } = useAnimations(fbx ? fbx.animations : [], mixerRootRef);

  useEffect(() => {
    if (fbx && fbx.animations.length > 0) {
      const animName = fbx.animations[0].name;
      if (actions[animName]) {
        actions[animName].reset().fadeIn(0.5).play();
      }
    }
  }, [actions, fbx]);



  if (!cloned) return null;

  // Render Industrial Leaning Stool (Ghế tựa đứng chống mỏi công nghiệp)
  // Worker leans their buttocks against the seat at Y = 0.42 while feet touch the floor
  return (
    <group position={position} rotation={rotation} dispose={null}>
      {/* 1. Stool Base plate on the floor */}
      <mesh position={[0, 0.01, -0.1]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.02, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* 2. Slanted supporting column */}
      <mesh position={[0, 0.16, -0.15]} rotation={[0.15, 0, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.28, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* 3. Height adjustment lever */}
      <mesh position={[0.08, 0.26, -0.13]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 0.1]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>
      {/* 4. Slanted seat cushion */}
      <mesh position={[0, 0.31, -0.14]} rotation={[-0.2, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.06, 0.24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} />
      </mesh>

      {/* Rigged character leaning on the stool (feet slightly lower to match lower seat) */}
      <group ref={mixerRootRef} position={[0, -0.07, 0.05]}>
        <group scale={[0.008, 0.008, 0.008]}>
          <primitive object={cloned} />
        </group>
      </group>
    </group>
  );
}

// Preload resource
try {
  useFBX.preload('./Typing.fbx');
} catch (e) {
  console.log("Failed preloading fbx", e);
}
