import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ScenePlan, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';

interface ThreeScene3DProps {
  width: number;
  height: number;
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  localFrame: number;
  fps: number;
  bass: number;
  mid: number;
  inverted: boolean;
}

const CameraSync: React.FC<{ cameraState: Camera3DState }> = ({ cameraState }) => {
  const { camera } = useThree();
  const deg = Math.PI / 180;
  // Lock Three.js 3D camera directly to our unified 6-DOF Movecam pose!
  camera.position.set(
    -cameraState.worldX * 0.0042,
    cameraState.worldY * 0.0042 + 0.15,
    6.4 - cameraState.worldZ * 0.0052
  );
  camera.rotation.set(
    cameraState.rotateX * deg * 0.52,
    -cameraState.rotateY * deg * 0.52,
    -cameraState.rotateZ * deg * 0.62
  );
  camera.updateProjectionMatrix();
  return null;
};

const PerspectiveFloorGrid: React.FC<{
  color: string;
  scrollZ: number;
  opacity: number;
}> = ({ color, scrollZ, opacity }) => {
  const geom = useMemo(() => {
    const pts: number[] = [];
    const halfW = 12;
    const depth = 22;
    const step = 1.25;
    for (let x = -halfW; x <= halfW; x += step) {
      pts.push(x, 0, -depth, x, 0, depth);
    }
    for (let z = -depth; z <= depth; z += step) {
      pts.push(-halfW, 0, z, halfW, 0, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <lineSegments geometry={geom} position={[0, -3.25, (scrollZ % 1.25) - 1.8]}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
};

const MultiColorCube: React.FC<{
  t: number;
  pulse: number;
  accent: string;
  accent2: string;
  highlight: string;
  ink: string;
}> = ({ t, pulse, accent, accent2, highlight, ink }) => {
  const scale = 0.68 + pulse * 0.12;
  return (
    <group position={[1.9, 2.5, -1.2]} rotation={[t * 0.65, t * 0.9, t * 0.35]} scale={[scale, scale, scale]}>
      <mesh>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial attach="material-0" color={accent} roughness={0.35} />
        <meshStandardMaterial attach="material-1" color={accent2} roughness={0.35} />
        <meshStandardMaterial attach="material-2" color={highlight} roughness={0.35} />
        <meshStandardMaterial attach="material-3" color={accent} roughness={0.35} />
        <meshStandardMaterial attach="material-4" color={accent2} roughness={0.35} />
        <meshStandardMaterial attach="material-5" color={ink} roughness={0.35} />
      </mesh>
    </group>
  );
};

const FloatingTorus: React.FC<{
  t: number;
  pulse: number;
  accent: string;
  accent2: string;
}> = ({ t, pulse, accent, accent2 }) => {
  const s = 0.76 + pulse * 0.1;
  return (
    <group>
      <mesh position={[1.8, 2.6, -1.0]} rotation={[Math.PI * 0.35 + t * 0.5, t * 0.8, t * 0.25]} scale={[s, s, s]}>
        <torusGeometry args={[0.78, 0.21, 24, 56]} />
        <meshStandardMaterial color={accent} metalness={0.38} roughness={0.22} />
      </mesh>
      <mesh position={[-1.9, -2.1, -1.4]} rotation={[t * 0.45, Math.PI * 0.25 - t * 0.6, 0]} scale={[0.55, 0.55, 0.55]}>
        <octahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color={accent2} metalness={0.25} roughness={0.3} />
      </mesh>
    </group>
  );
};

const OrbitalRings: React.FC<{
  t: number;
  pulse: number;
  accent: string;
  accent2: string;
}> = ({ t, pulse, accent, accent2 }) => {
  return (
    <group position={[0, 0.1, -2.8]} rotation={[0.45 + t * 0.16, t * 0.28, 0.2]}>
      <mesh scale={[1 + pulse * 0.05, 1 + pulse * 0.05, 1]}>
        <torusGeometry args={[2.65, 0.03, 16, 72]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} />
      </mesh>
      <mesh rotation={[Math.PI * 0.42, 0.5, t * 0.35]}>
        <torusGeometry args={[2.15, 0.025, 16, 72]} />
        <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
};

const PrismSpheres: React.FC<{
  t: number;
  pulse: number;
  accent: string;
  accent2: string;
}> = ({ t, pulse, accent, accent2 }) => {
  return (
    <group>
      <mesh position={[1.95, 2.3 + Math.sin(t * 1.1) * 0.22, -1.9]} scale={[1 + pulse * 0.06, 1 + pulse * 0.06, 1 + pulse * 0.06]}>
        <sphereGeometry args={[0.95, 32, 32]} />
        <meshStandardMaterial color={accent2} transparent opacity={0.46} roughness={0.15} />
      </mesh>
      <mesh position={[-2.0, -2.15 + Math.cos(t * 0.95) * 0.2, -2.0]}>
        <sphereGeometry args={[1.1, 32, 32]} />
        <meshStandardMaterial color={accent} transparent opacity={0.28} roughness={0.2} />
      </mesh>
    </group>
  );
};

const WireGridAndStars: React.FC<{
  t: number;
  pulse: number;
  accent: string;
  ink: string;
}> = ({ t, pulse, accent, ink }) => {
  const s = 0.74 + pulse * 0.1;
  return (
    <group>
      <mesh position={[1.9, 2.5, -1.3]} rotation={[t * 0.55, t * 0.85, 0.2]} scale={[s, s, s]}>
        <icosahedronGeometry args={[0.82, 0]} />
        <meshBasicMaterial color={accent} wireframe />
      </mesh>
      <mesh position={[-1.95, -2.2, -1.5]} rotation={[-t * 0.45, t * 0.65, t * 0.25]} scale={[0.7, 0.7, 0.7]}>
        <octahedronGeometry args={[0.78, 0]} />
        <meshBasicMaterial color={ink} wireframe transparent opacity={0.42} />
      </mesh>
    </group>
  );
};

export const ThreeScene3D: React.FC<ThreeScene3DProps> = ({
  width,
  height,
  scene,
  style,
  cameraState,
  localFrame,
  fps,
  mid,
  inverted,
}) => {
  const t = (scene.startFrame + localFrame) / fps;
  // Smooth: only reacts to kickPulse when beatPumpIntensity > 0 (off by default!)
  const pulse = cameraState.kickPulse;
  const pal = style.palette;
  const gridHex = inverted ? '#FFFFFF' : pal.ink;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: scene.photoArchetype === 'fullbleed-kinetic-punch' ? 0.45 : 0.92,
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 44, near: 0.1, far: 100, position: [0, 0.15, 6.4] }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <CameraSync cameraState={cameraState} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 5]} intensity={1.15} />
        <pointLight position={[-4, -3, 3]} intensity={0.6 + mid * 0.35} color={pal.accent} />

        <PerspectiveFloorGrid
          color={gridHex}
          scrollZ={t * 0.9}
          opacity={inverted ? 0.22 : 0.15}
        />

        {scene.threeObject === 'color-cube' && (
          <MultiColorCube t={t} pulse={pulse} accent={pal.accent} accent2={pal.accentSecondary} highlight={pal.highlight} ink={pal.ink} />
        )}
        {scene.threeObject === 'torus-ring' && (
          <FloatingTorus t={t} pulse={pulse} accent={pal.accent} accent2={pal.accentSecondary} />
        )}
        {scene.threeObject === 'floating-rings' && (
          <OrbitalRings t={t} pulse={pulse} accent={pal.accent} accent2={pal.accentSecondary} />
        )}
        {scene.threeObject === 'prism-spheres' && (
          <PrismSpheres t={t} pulse={pulse} accent={pal.accent} accent2={pal.accentSecondary} />
        )}
        {scene.threeObject === 'wire-grid-and-stars' && (
          <WireGridAndStars t={t} pulse={pulse} accent={pal.accent} ink={inverted ? '#FFFFFF' : pal.ink} />
        )}
      </ThreeCanvas>
    </div>
  );
};
