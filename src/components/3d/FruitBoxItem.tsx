import { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { FruitBox } from '../../types/simulation';
import { useSimulationStore } from '../../store/simulationStore';
import * as THREE from 'three';

export function FruitBoxItem({ data }: { data: FruitBox }) {
  const boxRef = useRef<THREE.Group>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);

  const { 
    conveyorSpeed, isRunning, 
    updateBoxPosition, removeBox, markQC, printLabel,
    qcMode, setActiveQCBoxId, triggerSorter, setPrinterLaserActive, setLatestScan,
    hologramMode, sealBox
  } = useSimulationStore();

  // Local state for workstation pauses
  const [hasWeighed, setHasWeighed] = useState(false);
  const [scalePaused, setScalePaused] = useState(false);
  const [scalePauseTimer, setScalePauseTimer] = useState(0);

  const [qcPaused, setQcPaused] = useState(false);
  const [qcPauseTimer, setQcPauseTimer] = useState(0);

  const [hasPrinted, setHasPrinted] = useState(false);
  const [isSorterTriggered, setIsSorterTriggered] = useState(false);
  const [localZ, setLocalZ] = useState(0);

  // Dynamic Canvas Texture for the printed label
  const labelTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    canvasRef.current = canvas;
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 120);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px Arial';
      ctx.fillText('VCTSoft Standard', 16, 28);
      
      // Barcode bars
      ctx.fillRect(16, 38, 4, 30);
      ctx.fillRect(24, 38, 8, 30);
      ctx.fillRect(36, 38, 2, 30);
      ctx.fillRect(42, 38, 6, 30);
      ctx.fillRect(52, 38, 4, 30);
      ctx.fillRect(60, 38, 2, 30);
      ctx.fillRect(66, 38, 8, 30);
      ctx.fillRect(78, 38, 4, 30);
      
      ctx.font = '9px monospace';
      ctx.fillText(data.qrCodeId.split('-')[0] || 'BOX', 16, 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('WAITING PRINT...', 110, 68);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    textureRef.current = tex;
    return tex;
  }, [data.qrCodeId]);

  // Update canvas texture dynamically when label gets printed
  useEffect(() => {
    if (data.labelPrinted && canvasRef.current && textureRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, 248, 120);

        ctx.fillStyle = '#f97316'; 
        ctx.font = 'bold 14px Arial';
        ctx.fillText('VCTSoft - KIỂM SOÁT NGUỒN GỐC', 12, 26);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px Arial';
        ctx.fillText(`MÃ QR: ${data.qrCodeId}`, 12, 46);
        ctx.fillText(`SẢN PHẨM: ${data.productName.toUpperCase()}`, 12, 64);
        ctx.fillText(`KL: ${data.weightKg} kg  |  SL: ${data.fruitCount} trái`, 12, 82);
        ctx.fillText(`NGÀY ĐÓNG GÓI: ${data.packingDate}`, 12, 100);

        ctx.fillStyle = data.qcStatus === 'Đạt' ? '#22c55e' : '#ef4444';
        ctx.fillRect(172, 88, 70, 26);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(data.qcStatus === 'Đạt' ? 'QC ĐẠT' : 'QC HỦY', 207, 105);
        ctx.textAlign = 'left'; 
        
        textureRef.current.needsUpdate = true;
      }
    }
  }, [data.labelPrinted, data.qcStatus, data.qrCodeId, data.productName, data.weightKg, data.fruitCount, data.packingDate]);

  // Render individual 3D fruit shapes in the box (for open carton)
  const fruits3D = useMemo(() => {
    const list = [];
    const seed = data.id.charCodeAt(0) || 10;
    
    let color = '#db2777'; 
    let args: [number, number, number] = [0.11, 0.11, 0.11]; 
    
    if (data.productName === 'Xoài') {
      color = '#fbbf24'; 
      args = [0.12, 0.17, 0.1]; 
    } else if (data.productName === 'Chôm chôm') {
      color = '#dc2626'; 
      args = [0.07, 0.07, 0.07]; 
    }

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const jitterX = (Math.sin(seed + r * 3 + c) * 0.05);
        const jitterZ = (Math.cos(seed + r * 5 + c) * 0.05);
        const posX = -0.45 + c * 0.3 + jitterX;
        const posZ = -0.22 + r * 0.44 + jitterZ;
        const posY = -0.05 + (Math.sin(r + c) * 0.02);

        list.push(
          <mesh key={`${r}-${c}`} position={[posX, posY, posZ]}>
            <sphereGeometry args={args as any} />
            <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
          </mesh>
        );
      }
    }
    return list;
  }, [data.productName, data.id]);

  useFrame((_state, delta) => {
    if (!isRunning || !boxRef.current) return;

    let currentX = data.positionX;

    // A. QC Sorter Reject Path (Step 3 - Fail at QC Table X = 7.0)
    if (data.qcStatus === 'Không đạt') {
      if (currentX >= 7.0) {
        if (!isSorterTriggered) {
          triggerSorter(7.0);
          setIsSorterTriggered(true);
        }
        const newZ = localZ - conveyorSpeed * delta * 3.5;
        setLocalZ(newZ);
        boxRef.current.position.z = newZ;
        updateBoxPosition(data.id, currentX, data.positionY, newZ);

        if (newZ < -1.8) {
          boxRef.current.position.y -= conveyorSpeed * delta * 1.5;
          if (boxRef.current.position.y < -1.2) {
            removeBox(data.id);
          }
        }
        return; 
      }
    }

    // B. If box is palletized or picked by Cobot, coordinate updates are driven by Cobot
    if (data.positionX >= 18.0) {
      boxRef.current.position.set(data.positionX, data.positionY, data.positionZ);
      return;
    }

    // C. Step 2: Tabletop Scale checkpoint pause (X = 3.5)
    if (currentX >= 3.5 && currentX < 3.55) {
      if (!hasWeighed) {
        setScalePaused(true);
        setLatestScan(data); // Display scale readout
        setHasWeighed(true);
        
        useSimulationStore.getState().addLog(
          `[CÂN ĐIỆN TỬ] Hộp ${data.qrCodeId} đặt lên bàn cân. Khối lượng: ${data.weightKg} kg.`,
          'scale'
        );
      }

      if (scalePaused) {
        if (qcMode === 'auto') {
          const nextTimer = scalePauseTimer + delta;
          setScalePauseTimer(nextTimer);
          if (nextTimer >= 1.5) { // 1.5s weighing delay completed
            setScalePaused(false);
            // Auto confirm in store
            useSimulationStore.getState().confirmBoxScale(data.id, data.fruitCount);
            useSimulationStore.getState().triggerDataTransmission([3.5, 0.2, 0], [5.2, 0.8, -1.5], '#3b82f6');
            const nextX = 3.56;
            boxRef.current.position.x = nextX;
            updateBoxPosition(data.id, nextX, data.positionY, 0);
          }
        } else {
          // Manual mode: Wait for isScaleConfirmed to be true (clicked on HMI)
          if (data.isScaleConfirmed) {
            setScalePaused(false);
            const nextX = 3.56;
            boxRef.current.position.x = nextX;
            updateBoxPosition(data.id, nextX, data.positionY, 0);
          }
        }
        return;
      }
    }

    // D. Step 3: Tabletop QC checkpoint pause (X = 7.0)
    if (currentX >= 7.0 && currentX < 7.05) {
      if (data.qcStatus === 'Chưa kiểm tra') {
        if (!qcPaused) {
          setQcPaused(true);
          setLatestScan(data); // Display scanner data
          if (qcMode === 'manual') {
            setActiveQCBoxId(data.id); // Block conveyor waiting for HMI button
          }
        }

        if (qcPaused) {
          if (qcMode === 'auto') {
            const nextTimer = qcPauseTimer + delta;
            setQcPauseTimer(nextTimer);
            if (nextTimer >= 1.2) { // 1.2s scanning laser delay completed
              const isPassed = Math.random() < 0.9;
              const notes = isPassed ? '' : (Math.random() > 0.5 ? 'Trái bị dập hỏng' : 'Khối lượng thiếu tiêu chuẩn');
              markQC(data.id, isPassed ? 'Đạt' : 'Không đạt', notes);
              useSimulationStore.getState().triggerDataTransmission([7.0, 0.2, 0], [5.2, 0.8, -1.5], isPassed ? '#22c55e' : '#ef4444');
              setQcPaused(false);
              
              if (isPassed) {
                const nextX = 7.06;
                boxRef.current.position.x = nextX;
                updateBoxPosition(data.id, nextX, data.positionY, 0);
              }
            }
          }
          return; // Block in manual mode until status changes
        }
      } else if (data.qcStatus === 'Đạt' && qcPaused) {
        // Unblock manual QC mode once user approves
        setQcPaused(false);
        const nextX = 7.06;
        boxRef.current.position.x = nextX;
        updateBoxPosition(data.id, nextX, data.positionY, 0);
        return;
      }
    }

    // E. General Movement physics
    let nextX = currentX + conveyorSpeed * delta;
    
    // Tape Sealer arch (Step 4 transition at X = 9.8)
    // Box flaps close as it enters the tape sealer
    if (nextX >= 9.8 && !data.isClosed && data.qcStatus === 'Đạt') {
      sealBox(data.id);
    }

    boxRef.current.position.x = nextX;
    updateBoxPosition(data.id, nextX, data.positionY, 0);

    // F. Step 4: Inkjet Printing (X = 14.0)
    if (nextX >= 14.0 && !hasPrinted && data.qcStatus === 'Đạt') {
      setHasPrinted(true);
      
      setPrinterLaserActive(true);
      setTimeout(() => setPrinterLaserActive(false), 300);
      
      const labelText = `QR: ${data.qrCodeId} | SP: ${data.productName} | KL: ${data.weightKg}kg | QC: ĐẠT`;
      printLabel(data.id, labelText);
      useSimulationStore.getState().triggerDataTransmission([5.2, 0.8, -1.5], [14.0, 0.8, 0], '#a855f7');
    }
  });

  const flapAngle = data.isClosed ? 0 : Math.PI / 2; 

  return (
    <group ref={boxRef} position={[data.positionX, data.positionY, data.positionZ]}>
      {/* 3D Fruits inside open box */}
      {!data.isClosed && (
        <group position={[0, 0.08, 0]}>
          {fruits3D}
        </group>
      )}

      {/* Main Box body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.5, 0.8]} />
        <meshStandardMaterial color="#c2410c" roughness={0.85} metalness={0.05} /> 
      </mesh>

      {/* Dynamic sticker printed label (Chỉ hiển thị sau khi máy in phun bắn tem nhãn ở Bước 4) */}
      {data.labelPrinted && (
        <mesh position={[0, 0, 0.405]} castShadow>
          <planeGeometry args={[0.8, 0.4]} />
          <meshStandardMaterial map={labelTexture} side={THREE.DoubleSide} roughness={0.4} />
        </mesh>
      )}

      {/* Cardboard Box Top Folding Lids */}
      {/* Left Flap */}
      <group position={[-0.6, 0.25, 0]} rotation={[0, 0, flapAngle]}>
        <mesh position={[0.2, 0.01, 0]}>
          <boxGeometry args={[0.4, 0.02, 0.78]} />
          <meshStandardMaterial color="#b45309" roughness={0.9} />
        </mesh>
      </group>
      
      {/* Right Flap */}
      <group position={[0.6, 0.25, 0]} rotation={[0, 0, -flapAngle]}>
        <mesh position={[-0.2, 0.01, 0]}>
          <boxGeometry args={[0.4, 0.02, 0.78]} />
          <meshStandardMaterial color="#b45309" roughness={0.9} />
        </mesh>
      </group>

      {/* Floating Tag HUD info */}
      <Html position={[0, 0.5, 0]} center>
        <div className="bg-slate-900/90 text-white p-1 rounded text-[8px] leading-tight font-mono border border-slate-700 shadow-md whitespace-nowrap select-none pointer-events-none">
          <strong className="text-orange-400">{data.qrCodeId.split('-')[0]}-{data.qrCodeId.split('-')[2]}</strong>
          <div className="text-[7px] text-slate-300">{data.weightKg}kg | {data.fruitCount} trái</div>
          <div className={`text-[7px] font-bold ${
            data.qcStatus === 'Đạt' ? 'text-green-400' :
            data.qcStatus === 'Không đạt' ? 'text-red-400' : 'text-yellow-400'
          }`}>
            QC: {data.qcStatus}
          </div>
        </div>
      </Html>

      {/* Sáng kiến 2 & 3: State-colored hologram ring under the box */}
      {hologramMode && (
        <mesh position={[0, -0.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.63, 32]} />
          <meshBasicMaterial color={
            data.qcStatus === 'Đạt' ? '#10b981' :
            data.qcStatus === 'Không đạt' ? '#ef4444' :
            data.isScaleConfirmed ? '#a855f7' : '#06b6d4'
          } side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}
    </group>
  );
}
