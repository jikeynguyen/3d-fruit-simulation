import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSimulationStore } from '../../store/simulationStore';

interface ConveyorBeltProps {
  position: [number, number, number];
  length: number;
  width?: number;
  color?: string;
  beltColor?: string;
}

export function ConveyorBelt({ position, length, width = 2.2, color = '#4a5568', beltColor = '#1a202c' }: ConveyorBeltProps) {
  const { isRunning, conveyorSpeed } = useSimulationStore();

  // Create a canvas texture for the rubber belt with vertical/horizontal grip patterns
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Background of the belt
      ctx.fillStyle = beltColor;
      ctx.fillRect(0, 0, 256, 256);
      
      // Draw rubber grip ribs (transverse lines)
      ctx.fillStyle = '#111827';
      for (let i = 0; i < 256; i += 32) {
        ctx.fillRect(i, 0, 10, 256);
      }

      // Add a subtle middle chain guide or texture
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(0, 120, 256, 16);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(length * 1.5, 1); // texture density based on length
    return tex;
  }, [length, beltColor]);

  // Texture scrolling animation
  useFrame((_state, delta) => {
    if (isRunning && texture) {
      // Negative offset translates texture along positive X axis
      texture.offset.x -= (conveyorSpeed * delta) * 0.3;
    }
  });

  return (
    <group position={position}>
      {/* Starting Roller / Cylinder */}
      <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, width + 0.1, 24]} />
        <meshStandardMaterial color="#718096" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Main Belt Body */}
      <mesh position={[length / 2, -0.25, 0]} receiveShadow>
        <boxGeometry args={[length, 0.5, width]} />
        <meshStandardMaterial map={texture} roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Conveyor Side Rails (Metallic safety rails) */}
      <mesh position={[length / 2, 0.05, width / 2 + 0.05]}>
        <boxGeometry args={[length, 0.15, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[length / 2, 0.05, -width / 2 - 0.05]}>
        <boxGeometry args={[length, 0.15, 0.1]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Conveyor Structural Legs */}
      <mesh position={[0.5, -0.75, 0]}>
        <boxGeometry args={[0.25, 1.0, width - 0.2]} />
        <meshStandardMaterial color="#2d3748" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[length - 0.5, -0.75, 0]}>
        <boxGeometry args={[0.25, 1.0, width - 0.2]} />
        <meshStandardMaterial color="#2d3748" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Ending Roller / Cylinder */}
      <mesh position={[length, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, width + 0.1, 24]} />
        <meshStandardMaterial color="#718096" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}
