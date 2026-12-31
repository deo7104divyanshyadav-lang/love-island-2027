import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSkyTextPoints } from './textures';
import { playFirecrackerBoom, playFirecrackerLaunch } from '../audio/sfx';

const MAX_PARTICLES = 2400;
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
  const baseTextPoints = useMemo(() => createSkyTextPoints(skyMessage, 900), [skyMessage]);
  const colorObj = useMemo(() => new THREE.Color(), []);

  function spawnBurst(x, y, z, primaryColor, count = 90) {
    playFirecrackerBoom(0.9);
    const list = particlesRef.current;
    for (let i = 0; i < count; i++) {
      if (list.length >= MAX_PARTICLES - 920) list.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.8 + Math.random() * 6.5;
      colorObj.set(i % 4 === 0 ? '#ffffff' : primaryColor);
      list.push({
        x,
        y,
        z,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed + 1.1,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        life: 0,
        maxLife: 1.3 + Math.random() * 0.9,
        r: colorObj.r,
        g: colorObj.g,
        b: colorObj.b,
      });
    }
  }

  function launchZoneFirecrackers(origin, showSkyText = true) {
    const baseColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    // Launch 3 colorful rockets from the zone
    for (let i = 0; i < 3; i++) {
      const col = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const spreadX = (i - 1) * 2.2;
      rocketsRef.current.push({
        x: origin[0] + spreadX * 0.4,
        y: origin[1] + 0.3,
        z: origin[2],
        targetY: 9 + Math.random() * 5.5,
        vy: 14 + Math.random() * 4,
        vx: spreadX * 1.1,
        vz: (Math.random() - 0.5) * 1.8,
        color: i === 1 ? baseColor : col,
        delay: i * 0.16,
        elapsed: 0,
        launched: false,
      });
    }

    if (showSkyText) {
      // Spawn shimmering "LOVE YOU BACCHA" firework text high in the sky
      skyTextRef.current = {
        life: 0,
        maxLife: 6.2,
        centerX: Math.max(-6, Math.min(6, origin[0] * 0.35)),
        centerY: 13.8,
        centerZ: Math.min(origin[2] - 10, -14),
        jitter: baseTextPoints.map(() => ({
          ox: (Math.random() - 0.5) * 0.18,
          oy: (Math.random() - 0.5) * 0.18,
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
        // Big finale barrage + sky text!
        const spots = [
          [-9, 0.3, -15],
          [0, 0.4, -18],
          [9, 0.3, -15],
          [-5, 0.3, -10],
          [5, 0.3, -10],
        ];
        spots.forEach((pos, idx) => {
          setTimeout(() => {
            launchZoneFirecrackers(pos, idx === 1);
          }, idx * 450);
        });
      } else {
        launchZoneFirecrackers(ev.position || [0, 0.3, -6], ev.showSkyText !== false);
      }
    });
  }, [events]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Update rockets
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

      // Trail sparks
      if (particlesRef.current.length < MAX_PARTICLES - 950) {
        colorObj.set(r.color);
        particlesRef.current.push({
          x: r.x,
          y: r.y,
          z: r.z,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -1.5,
          vz: (Math.random() - 0.5) * 0.6,
          life: 0,
          maxLife: 0.35,
          r: colorObj.r * 1.4,
          g: colorObj.g * 1.4,
          b: colorObj.b * 1.4,
        });
      }

      if (r.y >= r.targetY || r.vy <= 0.5) {
        spawnBurst(r.x, r.y, r.z, r.color, 95);
      } else {
        activeRockets.push(r);
      }
    }
    rocketsRef.current = activeRockets;

    // Update radial burst particles
    const alive = [];
    let ptr = 0;

    for (const p of particlesRef.current) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy -= 4.2 * dt;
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
        colors[ptr * 3] = p.r * fade * 2.2;
        colors[ptr * 3 + 1] = p.g * fade * 2.2;
        colors[ptr * 3 + 2] = p.b * fade * 2.2;
        ptr++;
      }
    }
    particlesRef.current = alive;

    // Render shimmering "LOVE YOU BACCHA" sky firework formation
    const st = skyTextRef.current;
    if (st) {
      st.life += dt;
      if (st.life >= st.maxLife) {
        skyTextRef.current = null;
      } else {
        const t = st.life;
        // Quick burst-in, long shimmer hold, gentle fade-out
        const expand = Math.min(1, t / 0.55);
        const eased = 1 - Math.pow(1 - expand, 3);
        const fade =
          t < 0.35
            ? t / 0.35
            : t > st.maxLife - 1.5
            ? Math.max(0, (st.maxLife - t) / 1.5)
            : 1;
        const driftY = Math.max(0, t - 2.0) * -0.18;

        for (let i = 0; i < baseTextPoints.length && ptr < MAX_PARTICLES; i++) {
          const [tx, ty] = baseTextPoints[i];
          const j = st.jitter[i];
          const twinkle = 0.72 + 0.55 * Math.sin(t * 9 + j.phase);
          const x = st.centerX + tx * eased + j.ox * (1 - eased) * 6;
          const y = st.centerY + ty * eased + driftY + Math.sin(t * 2.5 + j.phase) * 0.04;
          const z = st.centerZ + Math.cos(j.phase) * 0.15;

          positions[ptr * 3] = x;
          positions[ptr * 3 + 1] = y;
          positions[ptr * 3 + 2] = z;

          // Gradient of pink -> gold -> soft white sparkles
          const isGold = j.colIdx > 0.62;
          const isWhite = j.colIdx > 0.88;
          const br = fade * twinkle * 2.4;
          colors[ptr * 3] = br * (isWhite ? 1.0 : 1.0);
          colors[ptr * 3 + 1] = br * (isWhite ? 0.96 : isGold ? 0.8 : 0.38);
          colors[ptr * 3 + 2] = br * (isWhite ? 0.98 : isGold ? 0.35 : 0.72);
          ptr++;
        }
      }
    }

    // Clear unused vertices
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
        size={0.34}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}
