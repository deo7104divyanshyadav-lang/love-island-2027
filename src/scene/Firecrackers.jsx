import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSkyTextPoints } from './textures';
import { playFirecrackerBoom, playFirecrackerLaunch } from '../audio/sfx';

const MAX_PARTICLES = 2800;
const FIREWORK_PALETTE = [
  '#ff5fb2',
  '#ffd166',
  '#7ae2ff',
  '#c084fc',
  '#ff85a2',
  '#fff0a6',
  '#5efce8',
];

export default function Firecrackers({ events = [], skyMessage = 'LOVE YOU BACCHA' }) {
  const geomRef = useRef();
  const rocketsRef = useRef([]);
  const particlesRef = useRef([]);
  const skyTextRef = useRef(null);
  const handledIdsRef = useRef(new Set());

  const positions = useMemo(() => new Float32Array(MAX_PARTICLES * 3), []);
  const colors = useMemo(() => new Float32Array(MAX_PARTICLES * 3), []);
  // Sample crisp dense points for "LOVE YOU BACCHA"
  const baseTextPoints = useMemo(() => createSkyTextPoints(skyMessage, 1150), [skyMessage]);
  const colorObj = useMemo(() => new THREE.Color(), []);

  function spawnBurst(x, y, z, primaryColor, count = 95) {
    playFirecrackerBoom(0.95);
    const list = particlesRef.current;
    for (let i = 0; i < count; i++) {
      if (list.length >= MAX_PARTICLES - 1200) list.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.6 + Math.random() * 6.2;
      colorObj.set(i % 4 === 0 ? '#ffffff' : primaryColor);
      list.push({
        x,
        y,
        z,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed + 1.0,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.9,
        r: colorObj.r,
        g: colorObj.g,
        b: colorObj.b,
      });
    }
  }

  function launchZoneFirecrackers(origin, showSkyText = true) {
    const baseColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    for (let i = 0; i < 3; i++) {
      const col = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const spreadX = (i - 1) * 2.4;
      rocketsRef.current.push({
        x: origin[0] + spreadX * 0.4,
        y: origin[1] + 0.3,
        z: origin[2],
        targetY: 7.4 + Math.random() * 3.8, // right in the visible upper sky!
        vy: 13 + Math.random() * 3.5,
        vx: spreadX * 0.9,
        vz: (Math.random() - 0.5) * 1.4,
        color: i === 1 ? baseColor : col,
        delay: i * 0.14,
        elapsed: 0,
        launched: false,
      });
    }

    if (showSkyText) {
      // Positioned clearly in front & above the island so you ALWAYS see "LOVE YOU BACCHA"!
      skyTextRef.current = {
        life: 0,
        maxLife: 8.5,
        centerX: Math.max(-3.5, Math.min(3.5, origin[0] * 0.25)),
        centerY: 9.2,
        centerZ: Math.max(-22, Math.min(-10, origin[2] - 8.5)),
        scale: 0.72, // ~19.8 units wide — fits nicely in viewport!
        jitter: baseTextPoints.map(() => ({
          ox: (Math.random() - 0.5) * 0.22,
          oy: (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          colIdx: Math.random(),
        })),
      };
    }
  }

  useEffect(() => {
    events.forEach((ev) => {
      if (!ev || handledIdsRef.current.has(ev.id)) return;
      handledIdsRef.current.add(ev.id);
      if (handledIdsRef.current.size > 80) {
        const first = handledIdsRef.current.values().next().value;
        handledIdsRef.current.delete(first);
      }

      if (ev.finale) {
        const spots = [
          [-8, 0.3, -14],
          [0, 0.4, -16],
          [8, 0.3, -14],
          [-4, 0.3, -9],
          [4, 0.3, -9],
        ];
        spots.forEach((pos, idx) => {
          setTimeout(() => {
            launchZoneFirecrackers(pos, idx === 1);
          }, idx * 420);
        });
      } else {
        launchZoneFirecrackers(ev.position || [0, 0.3, -6], ev.showSkyText !== false);
      }
    });
  }, [events]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    const activeRockets = [];
    for (const r of rocketsRef.current) {
      r.elapsed += dt;
      if (r.elapsed < r.delay) {
        activeRockets.push(r);
        continue;
      }
      if (!r.launched) {
        r.launched = true;
        playFirecrackerLaunch();
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.vy -= 2.2 * dt;

      if (particlesRef.current.length < MAX_PARTICLES - 1200) {
        colorObj.set(r.color);
        particlesRef.current.push({
          x: r.x,
          y: r.y,
          z: r.z,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -1.5,
          vz: (Math.random() - 0.5) * 0.5,
          life: 0,
          maxLife: 0.35,
          r: colorObj.r * 1.5,
          g: colorObj.g * 1.5,
          b: colorObj.b * 1.5,
        });
      }

      if (r.y >= r.targetY || r.vy <= 0.5) {
        spawnBurst(r.x, r.y, r.z, r.color, 95);
      } else {
        activeRockets.push(r);
      }
    }
    rocketsRef.current = activeRockets;

    const alive = [];
    let ptr = 0;

    for (const p of particlesRef.current) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy -= 3.8 * dt;
      p.vx *= 0.985;
      p.vz *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      alive.push(p);

      if (ptr < MAX_PARTICLES) {
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        positions[ptr * 3] = p.x;
        positions[ptr * 3 + 1] = p.y;
        positions[ptr * 3 + 2] = p.z;
        colors[ptr * 3] = p.r * fade * 2.4;
        colors[ptr * 3 + 1] = p.g * fade * 2.4;
        colors[ptr * 3 + 2] = p.b * fade * 2.4;
        ptr++;
      }
    }
    particlesRef.current = alive;

    // Render BIG glowing shimmering "LOVE YOU BACCHA" in the night sky!
    const st = skyTextRef.current;
    if (st) {
      st.life += dt;
      if (st.life >= st.maxLife) {
        skyTextRef.current = null;
      } else {
        const t = st.life;
        const expand = Math.min(1, t / 0.55);
        const eased = 1 - Math.pow(1 - expand, 3);
        const fade =
          t < 0.35
            ? t / 0.35
            : t > st.maxLife - 1.8
            ? Math.max(0, (st.maxLife - t) / 1.8)
            : 1;
        const driftY = Math.max(0, t - 4.0) * -0.15;

        for (let i = 0; i < baseTextPoints.length && ptr < MAX_PARTICLES; i++) {
          const [tx, ty] = baseTextPoints[i];
          const j = st.jitter[i];
          const twinkle = 0.8 + 0.5 * Math.sin(t * 9 + j.phase);
          const x = st.centerX + tx * st.scale * eased + j.ox * (1 - eased) * 5;
          const y = st.centerY + ty * st.scale * eased + driftY + Math.sin(t * 2.6 + j.phase) * 0.04;
          const z = st.centerZ + Math.cos(j.phase) * 0.14;

          positions[ptr * 3] = x;
          positions[ptr * 3 + 1] = y;
          positions[ptr * 3 + 2] = z;

          const isGold = j.colIdx > 0.58;
          const isWhite = j.colIdx > 0.85;
          const br = fade * twinkle * 2.9;
          colors[ptr * 3] = br * 1.0;
          colors[ptr * 3 + 1] = br * (isWhite ? 0.96 : isGold ? 0.82 : 0.34);
          colors[ptr * 3 + 2] = br * (isWhite ? 0.98 : isGold ? 0.32 : 0.72);
          ptr++;
        }
      }
    }

    for (let i = ptr; i < MAX_PARTICLES; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -999;
      positions[i * 3 + 2] = 0;
    }

    if (geomRef.current) {
      geomRef.current.attributes.position.needsUpdate = true;
      geomRef.current.attributes.color.needsUpdate = true;
      geomRef.current.setDrawRange(0, ptr);
    }
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute
          attach="attributes-position"
          count={MAX_PARTICLES}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={MAX_PARTICLES}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.58}
        vertexColors
        transparent
        opacity={0.98}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
