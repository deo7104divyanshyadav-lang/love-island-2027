import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { CONFIG } from '../config';
import {
  createCinemaCanvasTexture,
  createNeonSignTexture,
  createPlaceholderPhotoTexture,
  createWaterBumpTexture,
  createWoodTexture,
} from './textures';

function Lantern({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.24, 0.5, 0.24]} />
        <meshStandardMaterial color="#1f1629" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[0.17, 0.28, 0.17]} />
        <meshStandardMaterial
          color="#ffd580"
          emissive="#ffae42"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <coneGeometry args={[0.22, 0.14, 4]} />
        <meshStandardMaterial color="#1a1222" roughness={0.5} />
      </mesh>
    </group>
  );
}

function PalmTree({ position, scale = 1, rotY = 0 }) {
  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      <mesh position={[0, 1.8, 0]} rotation={[0.08, 0, 0.1]}>
        <cylinderGeometry args={[0.12, 0.24, 3.6, 8]} />
        <meshStandardMaterial color="#4e3529" roughness={0.9} />
      </mesh>
      <group position={[0.2, 3.55, 0.12]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i * Math.PI * 2) / 6;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.9, -0.1, Math.sin(ang) * 0.9]}
              rotation={[Math.sin(ang) * 0.45, -ang, -0.45]}
            >
              <boxGeometry args={[1.9, 0.08, 0.42]} />
              <meshStandardMaterial color="#14534d" roughness={0.8} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function FirecrackerPot({ position, active }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.2, 0.26, 0.44, 8]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.14, 0.18, 0.12, 8]} />
        <meshStandardMaterial
          color={active ? '#fff099' : '#fbbf24'}
          emissive={active ? '#ff5fb2' : '#f59e0b'}
          emissiveIntensity={active ? 3.5 : 1.0}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function IslandWorld({
  coupleLabel = 'Ananya & Arjun',
  activeZone = 'pier',
  galleryOpen = false,
  cinemaOpen = false,
  cinemaVideoEl = null,
  cinemaPlaying = false,
  swingOccupied = false,
  danceActive = false,
  swingAngleRef,
  ferrisAngleRef,
  photoTextures,
}) {
  const waterRef = useRef();
  const swingRef = useRef();
  const ferrisWheelRef = useRef();
  const cabinRefs = useRef([]);
  const danceTilesRef = useRef([]);

  const waterBump = useMemo(() => createWaterBumpTexture(), []);
  const woodTex = useMemo(() => createWoodTexture(), []);

  const welcomeTex = useMemo(
    () =>
      createNeonSignTexture(coupleLabel, 'Welcome', {
        color: '#ffe5f4',
        glow: '#ff5fb2',
        font: 'italic bold 78px "Great Vibes", "Playfair Display", Georgia, serif',
        subFont: '600 32px "Plus Jakarta Sans", sans-serif',
      }),
    [coupleLabel]
  );

  const gallerySignTex = useMemo(
    () =>
      createNeonSignTexture('THE LOVE GALLERY', 'Enter to relive our memories', {
        width: 900,
        height: 260,
        color: '#ffd2f0',
        glow: '#ff5fb2',
        font: '700 66px "Playfair Display", Georgia, serif',
        subFont: '500 28px "Plus Jakarta Sans", sans-serif',
      }),
    []
  );

  const ourGalleryTex = useMemo(
    () =>
      createNeonSignTexture('Our Gallery', '', {
        color: '#ffd6ef',
        glow: '#ff4f9e',
        font: 'italic bold 118px "Great Vibes", Georgia, serif',
      }),
    []
  );

  const danceSignTex = useMemo(
    () =>
      createNeonSignTexture('Dance With Me', 'The dance floor is all yours tonight', {
        width: 960,
        height: 260,
        color: '#ffe6ff',
        glow: '#a855f7',
        font: 'italic bold 92px "Great Vibes", Georgia, serif',
        subFont: '500 26px "Plus Jakarta Sans", sans-serif',
      }),
    []
  );

  const fireworksSignTex = useMemo(
    () =>
      createNeonSignTexture('FIREWORKS ZONE', 'Step here to light up the sky', {
        width: 920,
        height: 240,
        color: '#ffe6a3',
        glow: '#ff5fb2',
        font: '800 68px "Plus Jakarta Sans", sans-serif',
        subFont: '500 28px "Plus Jakarta Sans", sans-serif',
      }),
    []
  );

  const yearTex = useMemo(
    () =>
      createNeonSignTexture('2027', '', {
        width: 760,
        height: 280,
        color: '#fff8df',
        glow: '#ffd166',
        font: '900 188px "Plus Jakarta Sans", sans-serif',
      }),
    []
  );

  const cinemaCanvas = useMemo(() => createCinemaCanvasTexture(), []);

  // Live VideoTexture from the single managed <video> element in App.jsx
  const cinemaVideoTexture = useMemo(() => {
    if (!cinemaVideoEl) return null;
    const tex = new THREE.VideoTexture(cinemaVideoEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [cinemaVideoEl]);

  const fallbackPhotos = useMemo(
    () => CONFIG.galleryPhotos.map((p, i) => createPlaceholderPhotoTexture(i, p.caption)),
    []
  );

  const heartBulbs = useMemo(() => {
    const pts = [];
    const total = 30;
    for (let i = 0; i < total; i++) {
      const t = (i / total) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3) * 0.145;
      const z = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.145;
      pts.push([x, 0.12, z]);
    }
    return pts;
  }, []);

  const archBulbs = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const ang = (i / 16) * Math.PI;
      pts.push([Math.cos(ang) * 3.1, Math.sin(ang) * 3.1, 0]);
    }
    return pts;
  }, []);

  const welcomeBulbs = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const ang = (i / 12) * Math.PI;
      pts.push([Math.cos(ang) * 2.55, Math.sin(ang) * 2.4 + 0.65, 0]);
    }
    return pts;
  }, []);

  const danceColors = ['#ff5fb2', '#ffd166', '#4ce8ff', '#a855f7', '#fb7185', '#34d399'];

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    waterBump.offset.x += delta * 0.03;
    waterBump.offset.y += delta * 0.018;

    cinemaCanvas.draw(t, coupleLabel);

    if (swingRef.current) {
      const amp = swingOccupied ? 0.38 : 0.08;
      const ang = Math.sin(t * 2.1) * amp;
      swingRef.current.rotation.x = ang;
      if (swingAngleRef) {
        swingAngleRef.current = ang;
      }
    }

    if (ferrisWheelRef.current) {
      const speed = 0.22;
      ferrisWheelRef.current.rotation.z += delta * speed;
      const wRot = ferrisWheelRef.current.rotation.z;
      if (ferrisAngleRef) {
        ferrisAngleRef.current = wRot;
      }
      // Keep ALL cabins upright as the Ferris Wheel spins!
      cabinRefs.current.forEach((cab) => {
        if (cab) cab.rotation.z = -wRot;
      });
    }

    // Pulse dance tiles
    danceTilesRef.current.forEach((mat, i) => {
      if (!mat) return;
      const pulse = danceActive ? 1.4 + Math.sin(t * 6 + i * 0.7) * 0.9 : 0.75 + Math.sin(t * 2 + i) * 0.25;
      mat.emissiveIntensity = pulse;
    });
  });

  const activePhotos = photoTextures && photoTextures.length > 0 ? photoTextures : fallbackPhotos;

  // Center-crop portrait 9:16 photo into a clean unstretched circle for the Photo Moon!
  const moonPhotoTex = useMemo(() => {
    const src = activePhotos[0];
    if (!src) return null;
    const cloned = src.clone();
    cloned.needsUpdate = true;
    cloned.colorSpace = THREE.SRGBColorSpace;
    const img = src.image;
    if (img && img.width && img.height) {
      const aspect = img.width / img.height;
      if (aspect < 1) {
        // Portrait image -> crop top/bottom slightly, keeping upper-center face framed nicely
        cloned.repeat.set(1, aspect);
        cloned.offset.set(0, (1 - aspect) * 0.62);
      } else if (aspect > 1) {
        cloned.repeat.set(1 / aspect, 1);
        cloned.offset.set((1 - 1 / aspect) * 0.5, 0);
      }
    }
    return cloned;
  }, [activePhotos]);

  return (
    <group>
      {/* Sky dome gradient + stars + moon */}
      <color attach="background" args={['#09061a']} />
      <fog attach="fog" args={['#140b2e', 34, 88]} />
      <Stars radius={68} depth={40} count={2400} factor={3.2} saturation={0.4} fade speed={0.8} />
      <Sparkles count={70} scale={[26, 8, 28]} position={[0, 4, -2]} size={2.2} speed={0.35} color="#ffd6f0" opacity={0.6} />

      {/* Gorgeous Circular Photo Moon featuring her real photo! */}
      <group position={[5.5, 13.8, -36]}>
        {/* Outer soft moonlit glow halo */}
        <mesh position={[0, 0, -0.35]}>
          <circleGeometry args={[6.4, 48]} />
          <meshBasicMaterial color="#ff99cc" transparent opacity={0.14} />
        </mesh>
        <mesh position={[0, 0, -0.22]}>
          <circleGeometry args={[5.35, 48]} />
          <meshBasicMaterial color="#ffe5f4" transparent opacity={0.25} />
        </mesh>
        {/* Glowing rim ring */}
        <mesh position={[0, 0, -0.08]}>
          <ringGeometry args={[4.68, 4.96, 64]} />
          <meshBasicMaterial color="#fff3cf" toneMapped={false} />
        </mesh>
        {/* Her real photo glowing as the Moon! */}
        <mesh position={[0, 0, 0]}>
          <circleGeometry args={[4.7, 64]} />
          <meshBasicMaterial map={moonPhotoTex || activePhotos[0]} toneMapped={false} />
        </mesh>
      </group>

      {/* Ambient & mood lights */}
      <hemisphereLight args={['#a99cff', '#2d143d', 0.95]} />
      <directionalLight position={[12, 22, -20]} intensity={0.95} color="#b8ccff" />
      <pointLight position={[0, 5, 12]} intensity={12} distance={18} color="#ffb86c" />
      <pointLight position={[0, 4, 6.8]} intensity={10} distance={14} color="#ff5fb2" />
      <pointLight position={[0, 4, -2.5]} intensity={14} distance={14} color="#ffd2a6" />
      <pointLight position={[-5.5, 4, -7.2]} intensity={16} distance={14} color="#a855f7" />
      <pointLight position={[0, 4.5, -11.5]} intensity={18} distance={16} color="#ffd166" />

      {/* Animated Ocean */}
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial
          color="#0b2859"
          metalness={0.55}
          roughness={0.22}
          bumpMap={waterBump}
          bumpScale={0.18}
          emissive="#091a42"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Main Sand Island */}
      <mesh position={[0, -0.35, -1.5]} scale={[1.05, 0.25, 1.38]}>
        <cylinderGeometry args={[12.5, 14.5, 2.8, 48]} />
        <meshStandardMaterial color="#8d6a78" roughness={0.92} />
      </mesh>
      {/* Inner lighter sand top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.5]} scale={[1.02, 1.32, 1]}>
        <circleGeometry args={[12.1, 48]} />
        <meshStandardMaterial color="#b58d94" roughness={0.95} />
      </mesh>

      {/* Decorative Palm Trees & Bushes */}
      <PalmTree position={[-9.5, 0, 7.2]} scale={0.95} rotY={0.4} />
      <PalmTree position={[9.2, 0, 6.8]} scale={1.05} rotY={2.1} />
      <PalmTree position={[-10.2, 0, -2.5]} scale={0.9} rotY={1.2} />
      <PalmTree position={[10.4, 0, -1.2]} scale={1.0} rotY={3.8} />
      <PalmTree position={[-8.8, 0, -11.5]} scale={0.95} rotY={0.8} />
      <PalmTree position={[9.5, 0, -11.8]} scale={1.08} rotY={2.8} />

      {/* =========================================
          ZONE 1: WELCOME PIER
         ========================================= */}
      <group position={[0, 0, 14.5]}>
        <mesh position={[0, -0.08, 1.2]}>
          <boxGeometry args={[4.2, 0.22, 9.2]} />
          <meshStandardMaterial map={woodTex} roughness={0.8} />
        </mesh>
        {/* Pier side posts + glowing lanterns */}
        {[-2.2, 1.0, 4.2].map((dz, i) => (
          <React.Fragment key={i}>
            <Lantern position={[-1.75, 0, dz]} />
            <Lantern position={[1.75, 0, dz]} />
          </React.Fragment>
        ))}
        {/* Welcome Arch */}
        <group position={[0, 0, -1.8]}>
          <mesh position={[-2.5, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.14, 3.0, 8]} />
            <meshStandardMaterial color="#4e3128" />
          </mesh>
          <mesh position={[2.5, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.14, 3.0, 8]} />
            <meshStandardMaterial color="#4e3128" />
          </mesh>
          {welcomeBulbs.map((p, i) => (
            <mesh key={i} position={p}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ffd166' : '#ff79c6'}
                emissive={i % 2 === 0 ? '#ffb703' : '#ff4f9e'}
                emissiveIntensity={2.4}
                toneMapped={false}
              />
            </mesh>
          ))}
          <mesh position={[0, 2.3, 0.08]}>
            <planeGeometry args={[4.4, 1.4]} />
            <meshBasicMaterial map={welcomeTex} transparent side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>

      {/* =========================================
          ZONE 2: GLOWING HEART SPOT
         ========================================= */}
      <group position={[0, 0, 6.8]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[2.9, 32]} />
          <meshBasicMaterial color="#ff5fb2" transparent opacity={0.14} />
        </mesh>
        {heartBulbs.map((pos, i) => (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial
              color="#ffe6f2"
              emissive="#ff4f9e"
              emissiveIntensity={activeZone === 'heart' ? 3.2 : 2.1}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* =========================================
          ZONE 3: OUTDOOR BEACH CINEMA
         ========================================= */}
      <group position={[-6.8, 0, 1.2]} rotation={[0, 0.45, 0]}>
        {/* Frame posts */}
        <mesh position={[-2.9, 2.35, -1.6]}>
          <boxGeometry args={[0.26, 4.7, 0.26]} />
          <meshStandardMaterial color="#3c261f" />
        </mesh>
        <mesh position={[2.9, 2.35, -1.6]}>
          <boxGeometry args={[0.26, 4.7, 0.26]} />
          <meshStandardMaterial color="#3c261f" />
        </mesh>
        <mesh position={[0, 4.62, -1.6]}>
          <boxGeometry args={[6.2, 0.3, 0.32]} />
          <meshStandardMaterial color="#3c261f" />
        </mesh>
        {/* Dark velvet backing */}
        <mesh position={[0, 2.35, -1.62]}>
          <boxGeometry args={[5.5, 4.35, 0.14]} />
          <meshStandardMaterial color="#140b24" />
        </mesh>
        {/* Centered 9:16 portrait screen (matches Untitled design.mp4 naturally with no stretch!) */}
        <mesh position={[0, 2.35, -1.52]}>
          <planeGeometry args={[2.32, 4.12]} />
          <meshBasicMaterial
            map={cinemaPlaying && cinemaVideoTexture ? cinemaVideoTexture : cinemaCanvas.texture}
            toneMapped={false}
          />
        </mesh>
        {/* Glowing neon trim around video screen */}
        <mesh position={[0, 2.35, -1.535]}>
          <planeGeometry args={[2.46, 4.26]} />
          <meshBasicMaterial color={cinemaPlaying ? '#ff5fb2' : '#7c3aed'} toneMapped={false} />
        </mesh>
        {/* Speakers */}
        <mesh position={[-2.25, 1.15, -1.35]}>
          <boxGeometry args={[0.68, 1.45, 0.55]} />
          <meshStandardMaterial color="#1d1829" />
        </mesh>
        <mesh position={[2.25, 1.15, -1.35]}>
          <boxGeometry args={[0.68, 1.45, 0.55]} />
          <meshStandardMaterial color="#1d1829" />
        </mesh>
        {/* Speaker woofers */}
        <mesh position={[-2.25, 1.38, -1.06]}>
          <circleGeometry args={[0.2, 16]} />
          <meshBasicMaterial color={cinemaPlaying ? '#ff79c6' : '#6b7280'} />
        </mesh>
        <mesh position={[2.25, 1.38, -1.06]}>
          <circleGeometry args={[0.2, 16]} />
          <meshBasicMaterial color={cinemaPlaying ? '#ff79c6' : '#6b7280'} />
        </mesh>
        {/* Cozy Beanbags (exact seat positions matched in App.jsx!) */}
        <mesh position={[-0.95, 0.3, 1.65]} scale={[1.15, 0.62, 1.15]}>
          <sphereGeometry args={[0.62, 16, 16]} />
          <meshStandardMaterial color="#e879f9" roughness={0.8} />
        </mesh>
        <mesh position={[0.95, 0.3, 1.65]} scale={[1.15, 0.62, 1.15]}>
          <sphereGeometry args={[0.62, 16, 16]} />
          <meshStandardMaterial color="#f472b6" roughness={0.8} />
        </mesh>
        {/* Extra 3rd cozy beanbag for 3-player mode */}
        <mesh position={[0, 0.28, 2.55]} scale={[1.1, 0.58, 1.1]}>
          <sphereGeometry args={[0.58, 16, 16]} />
          <meshStandardMaterial color="#a855f7" roughness={0.8} />
        </mesh>
        {/* Fairy light bulbs across top */}
        {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((bx, i) => (
          <mesh key={i} position={[bx, 4.4, -1.42]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial
              color="#fff0aa"
              emissive={cinemaOpen || cinemaPlaying ? '#ff5fb2' : '#ffd166'}
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        ))}
        <Lantern position={[-2.4, 0, 1.9]} />
        <Lantern position={[2.4, 0, 1.9]} />
      </group>

      {/* =========================================
          ZONE 4: BEACH SWING
         ========================================= */}
      <group position={[6.8, 0, 2.2]} rotation={[0, -0.45, 0]}>
        <mesh position={[-1.55, 1.65, 0]}>
          <boxGeometry args={[0.2, 3.3, 0.2]} />
          <meshStandardMaterial color="#593a2e" />
        </mesh>
        <mesh position={[1.55, 1.65, 0]}>
          <boxGeometry args={[0.2, 3.3, 0.2]} />
          <meshStandardMaterial color="#593a2e" />
        </mesh>
        <mesh position={[0, 3.25, 0]}>
          <boxGeometry args={[3.5, 0.22, 0.24]} />
          <meshStandardMaterial color="#593a2e" />
        </mesh>
        {/* Swing seat pivoting from top bar */}
        <group ref={swingRef} position={[0, 3.18, 0]}>
          <mesh position={[-0.95, -1.15, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.3, 6]} />
            <meshStandardMaterial color="#d4a373" />
          </mesh>
          <mesh position={[0.95, -1.15, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.3, 6]} />
            <meshStandardMaterial color="#d4a373" />
          </mesh>
          <mesh position={[0, -2.3, 0]}>
            <boxGeometry args={[2.1, 0.14, 0.72]} />
            <meshStandardMaterial color="#8d5b4c" />
          </mesh>
          <mesh position={[0, -1.96, -0.3]}>
            <boxGeometry args={[2.1, 0.52, 0.12]} />
            <meshStandardMaterial color="#73483b" />
          </mesh>
        </group>
        {/* Fairy bulbs on swing bar */}
        {[-1.3, -0.65, 0, 0.65, 1.3].map((x, i) => (
          <mesh key={i} position={[x, 3.08, 0.14]}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshStandardMaterial
              color="#ffe5f4"
              emissive="#ff79c6"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        ))}
        <Lantern position={[-2.0, 0, 1.0]} />
        <Lantern position={[2.0, 0, 1.0]} />
      </group>

      {/* =========================================
          ZONE 5: THE LOVE GALLERY HUT
         ========================================= */}
      <group position={[0, 0, -2.5]}>
        {/* Wooden floor */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[7.4, 0.14, 5.2]} />
          <meshStandardMaterial map={woodTex} roughness={0.75} />
        </mesh>
        {/* Back & Side Walls */}
        <mesh position={[0, 1.9, -2.5]}>
          <boxGeometry args={[7.4, 3.8, 0.25]} />
          <meshStandardMaterial color="#311f24" roughness={0.8} />
        </mesh>
        <mesh position={[-3.6, 1.9, 0]}>
          <boxGeometry args={[0.25, 3.8, 5.2]} />
          <meshStandardMaterial color="#2b1b20" roughness={0.8} />
        </mesh>
        <mesh position={[3.6, 1.9, 0]}>
          <boxGeometry args={[0.25, 3.8, 5.2]} />
          <meshStandardMaterial color="#2b1b20" roughness={0.8} />
        </mesh>
        {/* Roof (slightly translucent/hidden when user enters gallery view) */}
        {!galleryOpen && (
          <mesh position={[0, 4.35, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[5.8, 1.9, 4]} />
            <meshStandardMaterial color="#241521" roughness={0.85} />
          </mesh>
        )}
        {/* Exterior Neon Sign */}
        <mesh position={[0, 3.55, 2.7]}>
          <planeGeometry args={[4.4, 1.25]} />
          <meshBasicMaterial map={gallerySignTex} transparent side={THREE.DoubleSide} />
        </mesh>
        {/* Interior Neon "Our Gallery" */}
        <mesh position={[0, 3.16, -2.33]}>
          <planeGeometry args={[3.2, 0.95]} />
          <meshBasicMaterial map={ourGalleryTex} transparent />
        </mesh>
        {/* Pink curved rug inside */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.135, 0.2]}>
          <circleGeometry args={[1.9, 32]} />
          <meshStandardMaterial color="#f9a8d4" roughness={0.9} />
        </mesh>

        {/* 6 Gold-Framed Portrait Couple Photos (9:16) inside the hut */}
        {[
          { pos: [-2.05, 1.58, -2.34], rot: [0, 0, 0], idx: 0 },
          { pos: [0, 1.58, -2.34], rot: [0, 0, 0], idx: 1 },
          { pos: [2.05, 1.58, -2.34], rot: [0, 0, 0], idx: 2 },
          { pos: [-3.44, 1.58, -0.8], rot: [0, Math.PI / 2, 0], idx: 3 },
          { pos: [-3.44, 1.58, 1.0], rot: [0, Math.PI / 2, 0], idx: 4 },
          { pos: [3.44, 1.58, -0.1], rot: [0, -Math.PI / 2, 0], idx: 5 },
        ].map((frame) => (
          <group key={frame.idx} position={frame.pos} rotation={frame.rot}>
            <mesh position={[0, 0, -0.04]}>
              <boxGeometry args={[1.18, 1.92, 0.08]} />
              <meshStandardMaterial color="#e6b85c" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[0.99, 1.76]} />
              <meshBasicMaterial map={activePhotos[frame.idx % activePhotos.length]} />
            </mesh>
          </group>
        ))}

        {/* Warm porch lanterns */}
        <Lantern position={[-2.2, 0, 2.9]} />
        <Lantern position={[2.2, 0, 2.9]} />
      </group>

      {/* =========================================
          ZONE 6: NEON DANCE FLOOR
         ========================================= */}
      <group position={[-5.5, 0, -7.2]}>
        {/* 3x3 animated rainbow tiles */}
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const idx = r * 3 + c;
            const col = danceColors[idx % danceColors.length];
            return (
              <mesh
                key={idx}
                position={[(c - 1) * 1.48, 0.06, (r - 1) * 1.48]}
              >
                <boxGeometry args={[1.38, 0.1, 1.38]} />
                <meshStandardMaterial
                  ref={(el) => {
                    danceTilesRef.current[idx] = el;
                  }}
                  color={col}
                  emissive={col}
                  emissiveIntensity={1.1}
                  toneMapped={false}
                />
              </mesh>
            );
          })
        )}
        {/* Back neon arch (pushed cleanly behind dance area for unobstructed 360° view) */}
        <mesh position={[0, 0.35, -3.1]}>
          <torusGeometry args={[2.75, 0.1, 10, 36, Math.PI]} />
          <meshStandardMaterial
            color="#c084fc"
            emissive="#a855f7"
            emissiveIntensity={2.5}
            toneMapped={false}
          />
        </mesh>
        {/* Vertical LED light sticks */}
        {[-1.8, -0.9, 0, 0.9, 1.8].map((lx, i) => (
          <mesh key={i} position={[lx, 1.05, -3.15]}>
            <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
            <meshStandardMaterial
              color={danceColors[i % danceColors.length]}
              emissive={danceColors[i % danceColors.length]}
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* Sign */}
        <mesh position={[0, 3.65, -2.95]}>
          <planeGeometry args={[4.4, 1.2]} />
          <meshBasicMaterial map={danceSignTex} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* =========================================
          ZONE 7: GIANT FERRIS WHEEL
         ========================================= */}
      <group position={[7.6, 0, -6.5]} rotation={[0, -0.55, 0]}>
        {/* A-frame supports */}
        <mesh position={[-1.9, 2.9, 0.7]} rotation={[0.16, 0, -0.25]}>
          <cylinderGeometry args={[0.14, 0.18, 6.2, 8]} />
          <meshStandardMaterial color="#3b3355" />
        </mesh>
        <mesh position={[1.9, 2.9, 0.7]} rotation={[0.16, 0, 0.25]}>
          <cylinderGeometry args={[0.14, 0.18, 6.2, 8]} />
          <meshStandardMaterial color="#3b3355" />
        </mesh>
        <mesh position={[-1.9, 2.9, -0.7]} rotation={[-0.16, 0, -0.25]}>
          <cylinderGeometry args={[0.14, 0.18, 6.2, 8]} />
          <meshStandardMaterial color="#3b3355" />
        </mesh>
        <mesh position={[1.9, 2.9, -0.7]} rotation={[-0.16, 0, 0.25]}>
          <cylinderGeometry args={[0.14, 0.18, 6.2, 8]} />
          <meshStandardMaterial color="#3b3355" />
        </mesh>

        {/* Rotating wheel */}
        <group ref={ferrisWheelRef} position={[0, 5.6, 0]}>
          <mesh>
            <torusGeometry args={[4.2, 0.12, 10, 48]} />
            <meshStandardMaterial
              color="#ffe5f4"
              emissive="#ff79c6"
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, -0.35]}>
            <torusGeometry args={[4.2, 0.1, 10, 48]} />
            <meshStandardMaterial
              color="#d8b4fe"
              emissive="#a855f7"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
          {/* Spokes & Open Upright Scenic Cabins */}
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = (i / 8) * Math.PI * 2;
            const cx = Math.cos(ang) * 4.2;
            const cy = Math.sin(ang) * 4.2;
            const cabCol = i % 2 === 0 ? '#ff6fb5' : '#60a5fa';
            const cabGlow = i % 2 === 0 ? '#ff4f9e' : '#38bdf8';
            return (
              <group key={i}>
                <mesh rotation={[0, 0, ang]}>
                  <boxGeometry args={[8.4, 0.06, 0.06]} />
                  <meshStandardMaterial color="#cbd5e1" />
                </mesh>
                {/* Upright counter-rotated open gondola so seated players are clearly visible! */}
                <group
                  ref={(el) => {
                    cabinRefs.current[i] = el;
                  }}
                  position={[cx, cy, -0.18]}
                >
                  {/* Bench floor */}
                  <mesh position={[0, -0.45, 0]}>
                    <boxGeometry args={[1.38, 0.14, 1.15]} />
                    <meshStandardMaterial color={cabCol} emissive={cabGlow} emissiveIntensity={0.65} />
                  </mesh>
                  {/* Low back & front safety rails */}
                  <mesh position={[0, -0.12, -0.52]}>
                    <boxGeometry args={[1.38, 0.56, 0.08]} />
                    <meshStandardMaterial color={cabCol} emissive={cabGlow} emissiveIntensity={0.5} />
                  </mesh>
                  <mesh position={[0, -0.18, 0.52]}>
                    <boxGeometry args={[1.38, 0.24, 0.06]} />
                    <meshStandardMaterial color="#ffffff" transparent opacity={0.45} />
                  </mesh>
                  {/* Thin corner canopy posts */}
                  <mesh position={[-0.64, 0.25, -0.48]}>
                    <cylinderGeometry args={[0.03, 0.03, 1.35, 6]} />
                    <meshStandardMaterial color="#e2e8f0" />
                  </mesh>
                  <mesh position={[0.64, 0.25, -0.48]}>
                    <cylinderGeometry args={[0.03, 0.03, 1.35, 6]} />
                    <meshStandardMaterial color="#e2e8f0" />
                  </mesh>
                  <mesh position={[0, 0.92, -0.1]}>
                    <boxGeometry args={[1.42, 0.09, 1.15]} />
                    <meshStandardMaterial color={cabCol} emissive={cabGlow} emissiveIntensity={0.85} />
                  </mesh>
                </group>
              </group>
            );
          })}
        </group>
      </group>

      {/* =========================================
          ZONE 8: 2027 GLOWING ARCH
         ========================================= */}
      <group position={[0, 0, -11.5]}>
        {archBulbs.map((p, i) => (
          <mesh key={i} position={[p[0], p[1] + 0.15, p[2]]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fff4cc"
              emissive="#ffd166"
              emissiveIntensity={2.8}
              toneMapped={false}
            />
          </mesh>
        ))}
        <mesh position={[0, 1.8, 0.15]}>
          <planeGeometry args={[5.8, 2.2]} />
          <meshBasicMaterial map={yearTex} transparent side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <Lantern position={[-3.3, 0, 1.0]} />
        <Lantern position={[3.3, 0, 1.0]} />
      </group>

      {/* =========================================
          ZONE 9: DEDICATED FIRECRACKERS & FINALE DECK
         ========================================= */}
      <group position={[0, 0, -17.0]}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[8.5, 0.28, 4.6]} />
          <meshStandardMaterial color="#e9e4f0" roughness={0.4} />
        </mesh>
        {/* Sleek glass railings */}
        <mesh position={[0, 0.8, -2.2]}>
          <boxGeometry args={[8.4, 0.85, 0.08]} />
          <meshStandardMaterial color="#ff99cc" transparent opacity={0.28} />
        </mesh>
        {/* Dedicated glowing neon sign for the Firecrackers Zone */}
        <mesh position={[0, 2.55, -2.18]}>
          <planeGeometry args={[5.2, 1.35]} />
          <meshBasicMaterial map={fireworksSignTex} transparent side={THREE.DoubleSide} />
        </mesh>
        {/* Cluster of red & gold firecracker launcher pots ONLY here! */}
        <FirecrackerPot position={[-2.6, 0.25, -1.65]} active={activeZone === 'deck'} />
        <FirecrackerPot position={[-1.3, 0.25, -1.85]} active={activeZone === 'deck'} />
        <FirecrackerPot position={[0, 0.25, -1.9]} active={activeZone === 'deck'} />
        <FirecrackerPot position={[1.3, 0.25, -1.85]} active={activeZone === 'deck'} />
        <FirecrackerPot position={[2.6, 0.25, -1.65]} active={activeZone === 'deck'} />
        <Lantern position={[-3.8, 0.24, -1.8]} />
        <Lantern position={[3.8, 0.24, -1.8]} />
        <Lantern position={[-3.8, 0.24, 1.8]} />
        <Lantern position={[3.8, 0.24, 1.8]} />
      </group>
    </group>
  );
}
