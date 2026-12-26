"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type Pose = { open: number; turn: number; lean: number; glow: number };

/** One steel arm: a flat strip swept from the hinge to a cupped, scalloped tip. */
function armGeometry() {
  const rows = 260;
  const around = 40;
  const long = 4.35;
  const pos: number[] = [];
  const index: number[] = [];
  const { smoothstep, lerp } = THREE.MathUtils;
  for (let r = 0; r <= rows; r++) {
    const y = (r / rows) * long;
    const tip = smoothstep(y, 2.2, 3.0);
    const end = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 4) / (long - 4)) ** 2));
    const scallop = tip * 0.055 * Math.abs(Math.sin((y - 2.9) * 9)) * (y > 2.9 ? 1 : 0);
    const half = Math.max(0.004, (lerp(0.17, 0.5, tip) + scallop) * end);
    const arch = Math.sin(Math.min(1, y / 2.7) * Math.PI) * 0.13;
    for (let a = 0; a < around; a++) {
      const t = (a / around) * Math.PI * 2;
      // A squared-off oval, so the strip has flat faces and soft edges.
      const x = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.45 * half;
      const thick = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.7 * 0.035 * Math.max(0.15, end);
      pos.push(x, 0.1 - y, thick + arch + tip * (0.26 - (x / 0.5) ** 2 * 0.26) - tip * 0.05);
    }
  }
  for (let r = 0; r < rows; r++)
    for (let a = 0; a < around; a++) {
      const n = (a + 1) % around;
      const i = r * around;
      const j = i + around;
      index.push(i + a, i + n, j + a, i + n, j + n, j + a);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function Dust({ pose }: { pose: React.RefObject<Pose> }) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, seeds } = useMemo(() => {
    const n = 420;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    // A fixed low-discrepancy scatter, so every visit looks the same.
    const spread = Array.from({ length: n }, (_, i) => [(i * 0.754877) % 1, (i * 0.569840) % 1, (i * 0.331) % 1, i % 2 ? 1 : -1]);
    return { geometry: g, seeds: spread };
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const { open, glow } = pose.current;
    const p = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    seeds.forEach(([a, b, c, side], i) => {
      const fall = (t * (0.1 + b * 0.16) + a) % 1;
      const z = side * (0.5 + open * 2.5);
      p.setXYZ(i, (a - 0.5) * 1.1 + Math.sin(t * 0.7 + i) * 0.1, -1.9 - fall * 2.8 + b * 0.8, z + (c - 0.5) * 0.8);
    });
    p.needsUpdate = true;
    (ref.current.material as THREE.PointsMaterial).opacity = glow;
  });
  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial color="#d7ff3e" size={0.045} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Model({ pose }: { pose: React.RefObject<Pose> }) {
  const root = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const steel = useRef<THREE.MeshPhysicalMaterial>(null);
  const geometry = useMemo(() => armGeometry(), []);
  useFrame(({ pointer, clock }, dt) => {
    const { open, turn, lean, glow } = pose.current;
    const ease = 1 - Math.exp(-dt * 6);
    const r = root.current!;
    r.rotation.y += (turn + pointer.x * 0.35 - r.rotation.y) * ease;
    r.rotation.x += (-pointer.y * 0.16 - r.rotation.x) * ease;
    r.rotation.z += (lean - r.rotation.z) * ease;
    r.position.y = 1.55 + Math.sin(clock.elapsedTime * 0.9) * 0.05;
    left.current!.rotation.x += (open - left.current!.rotation.x) * ease * 1.6;
    right.current!.rotation.x += (-open - right.current!.rotation.x) * ease * 1.6;
    steel.current!.emissiveIntensity = glow * 0.22;
  });
  return (
    <group ref={root} position={[0, 1.55, 0]}>
      <group ref={left}><mesh geometry={geometry} rotation={[0, Math.PI, 0]}><meshPhysicalMaterial ref={steel} color="#cfcad6" metalness={1} roughness={0.32} side={THREE.DoubleSide} emissive="#7b4dff" emissiveIntensity={0} /></mesh></group>
      <group ref={right}><mesh geometry={geometry}><meshPhysicalMaterial color="#cfcad6" metalness={1} roughness={0.32} side={THREE.DoubleSide} /></mesh></group>
      <mesh position={[0, 0.12, 0]} scale={[1, 1, 1.05]}>
        <sphereGeometry args={[0.44, 48, 32]} />
        <meshPhysicalMaterial color="#b4ec00" roughness={0.35} clearcoat={0.7} clearcoatRoughness={0.12} emissive="#d7ff3e" emissiveIntensity={0.16} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.43, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.17, 0.2, 0.09, 32]} />
          <meshPhysicalMaterial color="#e8e4ee" metalness={1} roughness={0.2} />
        </mesh>
      ))}
      <Dust pose={pose} />
    </group>
  );
}

export default function Tongs3D({ pose, active }: { pose: React.RefObject<Pose>; active: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0, 8.2], fov: 34 }} dpr={[1, 1.75]} gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping }} frameloop={active ? "always" : "never"} style={{ pointerEvents: "none" }} eventSource={typeof document === "undefined" ? undefined : document.body} eventPrefix="client">
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={["#584a70"]} />
        <Lightformer intensity={4} position={[0, 4, 3]} scale={[8, 3, 1]} color="#fff3d6" />
        <Lightformer intensity={3} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 5, 1]} color="#ffffff" />
        <Lightformer intensity={2.4} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color="#b9a2ff" />
        <Lightformer intensity={1.4} position={[0, -4, 2]} rotation-x={-Math.PI / 2} scale={[6, 4, 1]} color="#d7ff3e" />
      </Environment>
      <Model pose={pose} />
    </Canvas>
  );
}
