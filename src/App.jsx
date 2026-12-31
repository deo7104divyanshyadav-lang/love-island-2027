import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { io } from 'socket.io-client';
import { CONFIG } from './config';
import IslandWorld from './scene/IslandWorld';
import ChibiAvatar from './scene/ChibiAvatar';
import Firecrackers from './scene/Firecrackers';
import Lobby from './components/Lobby';
import HUD from './components/HUD';
import LoveLetterModal from './components/LoveLetterModal';
import CinemaModal from './components/CinemaModal';
import OutroOverlay from './components/OutroOverlay';
import SwingMusicPanel from './components/SwingMusicPanel';
import { playLoveChime, setSfxMuted } from './audio/sfx';

const PLAYER_COLORS = ['#ff6fb5', '#7c9cff', '#ffd166'];

const CINEMA_ORIGIN = [-6.8, 0, 1.2];
const CINEMA_ROT_Y = 0.45;
function cinemaLocalToWorld(lx, ly, lz) {
  const c = Math.cos(CINEMA_ROT_Y);
  const s = Math.sin(CINEMA_ROT_Y);
  return [
    CINEMA_ORIGIN[0] + lx * c + lz * s,
    CINEMA_ORIGIN[1] + ly,
    CINEMA_ORIGIN[2] - lx * s + lz * c,
  ];
}
const CINEMA_FACE_SCREEN_ROT = Math.PI + CINEMA_ROT_Y;
const CINEMA_SEATS = [
  cinemaLocalToWorld(-0.95, 0.36, 1.65),
  cinemaLocalToWorld(0.95, 0.36, 1.65),
  cinemaLocalToWorld(0, 0.34, 2.55),
];
const CINEMA_CAM_POS = cinemaLocalToWorld(0, 2.7, 5.9);
const CINEMA_CAM_LOOK = cinemaLocalToWorld(0, 2.2, -1.2);

// Exact world transforms matching IslandWorld.jsx Beach Swing & Ferris Wheel!
const SWING_ORIGIN = [6.8, 0, 2.2];
const SWING_ROT_Y = -0.45;
const SWING_PIVOT_Y = 3.18;
const SWING_SEAT_LOCAL_Y = -2.28; // Snugly on top of the wooden swing bench!

function getSwingSeatWorld(swingAngle, seatOffsetX = 0) {
  const lx = seatOffsetX;
  const ly = SWING_SEAT_LOCAL_Y;
  const lz = 0.04;
  // Rotate around local X pivot by swingAngle
  const rx = lx;
  const ry = ly * Math.cos(swingAngle) - lz * Math.sin(swingAngle);
  const rz = ly * Math.sin(swingAngle) + lz * Math.cos(swingAngle);
  // Rotate around Y by SWING_ROT_Y and translate to SWING_ORIGIN
  const c = Math.cos(SWING_ROT_Y);
  const s = Math.sin(SWING_ROT_Y);
  return [
    SWING_ORIGIN[0] + rx * c + rz * s,
    SWING_ORIGIN[1] + SWING_PIVOT_Y + ry,
    SWING_ORIGIN[2] - rx * s + rz * c,
  ];
}

const FERRIS_ORIGIN = [7.6, 0, -6.5];
const FERRIS_ROT_Y = -0.55;
const FERRIS_CENTER_Y = 5.6;
const FERRIS_RADIUS = 4.2;

function getFerrisCabinWorld(wheelAngle, seatOffsetX = 0, localOffsetY = -0.44, localOffsetZ = -0.05) {
  // Cabin 0 center in wheel group local space
  const cabX = Math.cos(wheelAngle) * FERRIS_RADIUS;
  const cabY = Math.sin(wheelAngle) * FERRIS_RADIUS + FERRIS_CENTER_Y;
  // Because cabin counter-rotates to stay upright, seat offset is added directly!
  const lx = cabX + seatOffsetX;
  const ly = cabY + localOffsetY;
  const lz = localOffsetZ;
  const c = Math.cos(FERRIS_ROT_Y);
  const s = Math.sin(FERRIS_ROT_Y);
  return [
    FERRIS_ORIGIN[0] + lx * c + lz * s,
    FERRIS_ORIGIN[1] + ly,
    FERRIS_ORIGIN[2] - lx * s + lz * c,
  ];
}

function clampIslandPosition(x, z) {
  // Keep players on the pier or the main island ellipse
  const onPier = Math.abs(x) <= 2.0 && z >= 9.0 && z <= 19.6;
  const onDeck = Math.abs(x) <= 4.0 && z <= -14.5 && z >= -19.2;
  if (onPier || onDeck) return [x, z];

  const nx = x / 11.4;
  const nz = (z + 1.5) / 14.8;
  const d = Math.hypot(nx, nz);
  if (d > 1) {
    return [(nx / d) * 11.4, (nz / d) * 14.8 - 1.5];
  }
  return [x, z];
}

function getZoneAt(x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const zone of CONFIG.zones) {
    const d = Math.hypot(x - zone.position[0], z - zone.position[2]);
    if (d <= zone.radius && d < bestDist) {
      best = zone;
      bestDist = d;
    }
  }
  return best;
}

function SceneRig({
  entered,
  playersRef,
  activePlayerId,
  joystickRef,
  keysRef,
  cameraMode,
  swingAngleRef,
  ferrisAngleRef,
  headYawRef,
  headPitchRef,
  lookingAtSky,
  skyPeekUntilRef,
  onPositionTick,
  onActiveZoneChange,
  onNearbyPlayerChange,
  coupleState,
}) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtVec = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 1.2, 6), []);
  const lastSyncRef = useRef(0);
  const lastZoneIdRef = useRef('pier');

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (!entered) {
      // Gentle scenic orbit preview behind Lobby card
      const px = Math.sin(t * 0.14) * 16;
      const pz = Math.cos(t * 0.14) * 16 + 4;
      camera.position.lerp(new THREE.Vector3(px, 8.2, pz), dt * 1.5);
      camera.lookAt(0, 2.0, -2.5);
      return;
    }

    const list = playersRef.current;
    const me = list.find((p) => p.id === activePlayerId);

    if (me) {
      if (cameraMode === 'gallery') {
        // Free head-look inside The Love Gallery so you can view ALL 6 photos (left, back, right walls)!
        const gKeys = keysRef.current;
        if (gKeys.has('KeyQ')) headYawRef.current += dt * 1.8;
        if (gKeys.has('KeyE')) headYawRef.current -= dt * 1.8;
        if (gKeys.has('KeyR')) headPitchRef.current = Math.min(0.6, headPitchRef.current + dt * 1.2);
        if (gKeys.has('KeyF')) headPitchRef.current = Math.max(-0.35, headPitchRef.current - dt * 1.2);

        const gYaw = Math.max(-1.45, Math.min(1.45, headYawRef.current));
        const gPitch = Math.max(-0.3, Math.min(0.55, headPitchRef.current));
        targetPos.set(0, 2.05, 1.35);
        const dist = 4.2;
        lookAtVec.set(
          -Math.sin(gYaw) * dist,
          1.75 + Math.sin(gPitch) * dist * 0.75,
          1.35 - Math.cos(gYaw) * dist
        );
      } else if (cameraMode === 'cinema') {
        targetPos.set(CINEMA_CAM_POS[0], CINEMA_CAM_POS[1], CINEMA_CAM_POS[2]);
        lookAtVec.set(CINEMA_CAM_LOOK[0], CINEMA_CAM_LOOK[1], CINEMA_CAM_LOOK[2]);
      } else if (cameraMode === 'swing') {
        // Lock BOTH (all) players pixel-tight onto the moving wooden swing bench!
        const swAng = swingAngleRef.current || 0;
        const offsets = [-0.46, 0.46, 0];
        list.forEach((p, idx) => {
          const wp = getSwingSeatWorld(swAng, offsets[idx % offsets.length]);
          p.position[0] = wp[0];
          p.position[1] = wp[1];
          p.position[2] = wp[2];
          p.rotation = SWING_ROT_Y;
          p.pitch = swAng;
          p.animation = 'sit';
        });
        targetPos.set(SWING_ORIGIN[0] - 2.6, 2.55, SWING_ORIGIN[2] + 5.2);
        lookAtVec.set(SWING_ORIGIN[0], 1.55, SWING_ORIGIN[2]);
      } else if (cameraMode === 'ferris') {
        // Lock BOTH (all) players pixel-tight INSIDE upright rotating Cabin 0!
        const wAng = ferrisAngleRef.current || 0;
        const offsets = [-0.3, 0.3, 0];
        list.forEach((p, idx) => {
          const wp = getFerrisCabinWorld(wAng, offsets[idx % offsets.length]);
          p.position[0] = wp[0];
          p.position[1] = wp[1];
          p.position[2] = wp[2];
          p.rotation = FERRIS_ROT_Y;
          p.pitch = 0;
          p.animation = 'ferris';
        });
        // Smoothly follow Cabin 0 from right in front so you clearly see them riding into the moonlit sky!
        const cabCenter = getFerrisCabinWorld(wAng, 0, 0.3, 0);
        const camWorld = getFerrisCabinWorld(wAng, -1.2, 1.0, 5.8);
        targetPos.set(camWorld[0], Math.max(2.2, camWorld[1]), camWorld[2]);
        lookAtVec.set(cabCenter[0], cabCenter[1], cabCenter[2]);
      } else if (cameraMode === 'dance') {
        // Smooth full 360° cinematic dance orbit + user drag with ZERO barriers!
        const danceCenterX = -5.5;
        const danceCenterZ = -7.2;
        const orbitKeys = keysRef.current;
        if (orbitKeys.has('KeyQ')) headYawRef.current += dt * 1.8;
        if (orbitKeys.has('KeyE')) headYawRef.current -= dt * 1.8;
        if (orbitKeys.has('KeyR')) headPitchRef.current = Math.min(0.75, headPitchRef.current + dt * 1.2);
        if (orbitKeys.has('KeyF')) headPitchRef.current = Math.max(-0.2, headPitchRef.current - dt * 1.2);

        const orbitAngle = t * 0.35 + headYawRef.current;
        const radius = 5.4;
        const pitchLift = lookingAtSky ? 0.55 : headPitchRef.current;
        const camY = Math.max(1.8, 2.85 - pitchLift * 2.1);

        targetPos.set(
          danceCenterX + Math.sin(orbitAngle) * radius,
          camY,
          danceCenterZ + Math.cos(orbitAngle) * radius
        );
        lookAtVec.set(
          danceCenterX,
          1.35 + Math.max(0, pitchLift) * 7.5,
          danceCenterZ
        );
      } else if (cameraMode === 'outro') {
        targetPos.set(0, 12.5, -26.5);
        lookAtVec.set(0, 3.0, -2.0);
      } else if (cameraMode === 'outroPrompt') {
        targetPos.set(0, 6.5, -23.5);
        lookAtVec.set(0, 2.2, -6.0);
      } else {
        // Safety self-heal: whenever in free-roam 'follow' mode, never leave a player frozen in sit/ferris/dance!
        if (me.animation === 'sit' || me.animation === 'ferris' || me.animation === 'dance') {
          me.animation = 'idle';
        }
        me.position[1] = 0;
        me.pitch = 0;

        // Free movement via Virtual Joystick + WASD / Arrow keys
        let mx = joystickRef.current.x;
        let mz = joystickRef.current.y;
        const keys = keysRef.current;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;

        const len = Math.hypot(mx, mz);
        const speed = 5.4;

        if (len > 0.08) {
          mx /= Math.max(1, len);
          mz /= Math.max(1, len);

          // Rotate movement input by current camera yaw so W/Joystick-Up ALWAYS moves where you are looking!
          const camYaw = headYawRef.current;
          const cosY = Math.cos(camYaw);
          const sinY = Math.sin(camYaw);
          const worldDX = mx * cosY + mz * sinY;
          const worldDZ = -mx * sinY + mz * cosY;

          const nextX = me.position[0] + worldDX * speed * dt;
          const nextZ = me.position[2] + worldDZ * speed * dt;
          const [cx, cz] = clampIslandPosition(nextX, nextZ);
          me.position[0] = cx;
          me.position[2] = cz;
          me.rotation = Math.atan2(worldDX, worldDZ);
          if (coupleState.active !== 'holdHands') {
            me.animation = 'walk';
          }

          // If holding hands with partner, pull partner softly right beside you!
          if (coupleState.active === 'holdHands' && coupleState.targetId) {
            const partner = list.find((p) => p.id === coupleState.targetId);
            if (partner) {
              const sideOffsetX = Math.cos(me.rotation) * 0.72;
              const sideOffsetZ = -Math.sin(me.rotation) * 0.72;
              partner.position[0] += (me.position[0] + sideOffsetX - partner.position[0]) * Math.min(1, dt * 8);
              partner.position[2] += (me.position[2] + sideOffsetZ - partner.position[2]) * Math.min(1, dt * 8);
              partner.rotation = me.rotation;
              partner.animation = 'holdHands';
            }
          }
        } else if (me.animation === 'walk') {
          me.animation = 'idle';
        }

        // Smooth UNLIMITED 360° Q/E yaw + R/F pitch camera & head look (ZERO barrier!)
        const lookKeys = keysRef.current;
        if (lookKeys.has('KeyQ')) {
          headYawRef.current += dt * 1.9;
        } else if (lookKeys.has('KeyE')) {
          headYawRef.current -= dt * 1.9;
        }
        if (lookKeys.has('KeyR')) {
          headPitchRef.current = Math.min(0.75, headPitchRef.current + dt * 1.4);
        } else if (lookKeys.has('KeyF')) {
          headPitchRef.current = Math.max(-0.25, headPitchRef.current - dt * 1.4);
        }

        const effPitch = lookingAtSky ? 0.56 : headPitchRef.current;
        const effYaw = headYawRef.current;

        // Full 360° third-person orbit camera around the player!
        const camDist = 7.4;
        const camHeight = effPitch > 0.25 ? 2.4 : 4.5 - effPitch * 2.2;
        targetPos.set(
          me.position[0] + Math.sin(effYaw) * camDist,
          me.position[1] + Math.max(1.8, camHeight),
          me.position[2] + Math.cos(effYaw) * camDist
        );
        const lookDist = 12;
        const lookHeight = 1.6 + Math.tan(effPitch) * lookDist;
        lookAtVec.set(
          me.position[0] - Math.sin(effYaw) * lookDist * 0.45,
          me.position[1] + lookHeight,
          me.position[2] - Math.cos(effYaw) * lookDist * 0.45
        );
      }

      // Reset pitch when not on swing
      if (cameraMode !== 'swing') {
        me.pitch = 0;
      }

      // Check zone & nearby players periodically (every ~100ms)
      if (t - lastSyncRef.current > 0.1) {
        lastSyncRef.current = t;
        const zone = getZoneAt(me.position[0], me.position[2]);
        const newZoneId = zone ? zone.id : null;
        if (newZoneId !== lastZoneIdRef.current) {
          lastZoneIdRef.current = newZoneId;
          onActiveZoneChange(zone);
        }

        let closest = null;
        let closestDist = 2.9;
        for (const other of list) {
          if (other.id === me.id) continue;
          const d = Math.hypot(other.position[0] - me.position[0], other.position[2] - me.position[2]);
          if (d < closestDist) {
            closest = other;
            closestDist = d;
          }
        }
        onNearbyPlayerChange(closest);
        onPositionTick(me);
      }
    }

    camera.position.lerp(targetPos, Math.min(1, dt * 3.8));
    currentLook.lerp(lookAtVec, Math.min(1, dt * 4.5));
    camera.lookAt(currentLook);
  });

  return null;
}

export default function App() {
  const [entered, setEntered] = useState(false);
  const [mode, setMode] = useState('local');
  const [roomCode, setRoomCode] = useState('LOVE27');
  const [players, setPlayers] = useState([
    { id: 'p1', name: 'Arjun', gender: 'male', color: PLAYER_COLORS[0], position: [-0.75, 0, 15.8], rotation: Math.PI, animation: 'idle', zone: 'pier' },
    { id: 'p2', name: 'Ananya', gender: 'female', color: PLAYER_COLORS[1], position: [0.75, 0, 15.8], rotation: Math.PI, animation: 'idle', zone: 'pier' },
  ]);
  const [activePlayerId, setActivePlayerId] = useState('p1');
  const [activeZone, setActiveZone] = useState(CONFIG.zones[0]);
  const [nearbyPlayer, setNearbyPlayer] = useState(null);
  const [activeCoupleAction, setActiveCoupleAction] = useState(null);
  const [coupleTargetId, setCoupleTargetId] = useState(null);
  const [coupleBanner, setCoupleBanner] = useState('');
  const [muted, setMuted] = useState(false);

  // Interactive zone overlays
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [cinemaActive, setCinemaActive] = useState(false);
  const [cinemaPlaying, setCinemaPlaying] = useState(false);
  const [cinemaVideoEl, setCinemaVideoEl] = useState(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [swingActive, setSwingActive] = useState(false);
  const [danceActive, setDanceActive] = useState(false);
  const [ferrisActive, setFerrisActive] = useState(false);
  const [outroStage, setOutroStage] = useState(null); // null | 'prompt' | 'finale'
  const [lookingAtSky, setLookingAtSky] = useState(false);
  const [musicPanelOpen, setMusicPanelOpen] = useState(false);
  const [sharedMusicUrl, setSharedMusicUrl] = useState('');
  const [sharedMusicBy, setSharedMusicBy] = useState('');

  // Firecracker events queue
  const [fireEvents, setFireEvents] = useState([]);
  const zoneCooldownRef = useRef({});
  const cinemaCooldownRef = useRef(0);
  const cinemaActiveRef = useRef(false);
  cinemaActiveRef.current = cinemaActive;
  const socketRef = useRef(null);
  const playersRef = useRef(players);
  const joystickRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef(new Set());
  const swingAngleRef = useRef(0);
  const ferrisAngleRef = useRef(0);
  const headYawRef = useRef(0);
  const headPitchRef = useRef(0);
  const skyPeekUntilRef = useRef(0);
  const dragLookRef = useRef({ active: false, x: 0, y: 0 });
  const audioRef = useRef(null);
  const cinemaVideoRef = useRef(null);
  const [photoTextures, setPhotoTextures] = useState([]);

  playersRef.current = players;

  // Attempt loading user photos from /public/photos (gracefully keeps gorgeous placeholders if missing)
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const loaded = [];
    let settled = 0;

    CONFIG.galleryPhotos.forEach((p, idx) => {
      loader.load(
        p.url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          loaded[idx] = tex;
          settled++;
          if (settled === CONFIG.galleryPhotos.length && loaded.filter(Boolean).length > 0) {
            setPhotoTextures(loaded.filter(Boolean));
          }
        },
        undefined,
        () => {
          settled++;
        }
      );
    });
  }, []);

  // Keyboard movement listeners
  useEffect(() => {
    const down = (e) => keysRef.current.add(e.code);
    const up = (e) => keysRef.current.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Show temporary banner text
  const flashBanner = useCallback((msg, ms = 3200) => {
    setCoupleBanner(msg);
    setTimeout(() => {
      setCoupleBanner((prev) => (prev === msg ? '' : prev));
    }, ms);
  }, []);

  const triggerFirecrackers = useCallback(
    (position, showSkyText = true, finale = false, zoneId = 'custom') => {
      const ev = {
        id: `${Date.now()}-${Math.random()}`,
        position,
        showSkyText,
        finale,
        zoneId,
      };
      setFireEvents((prev) => [...prev.slice(-16), ev]);
      if (mode === 'online' && socketRef.current) {
        if (finale) {
          socketRef.current.emit('fireworks:finale');
        } else {
          socketRef.current.emit('zone:firecrackers', {
            zoneId,
            position,
            showSkyText,
            skyText: CONFIG.skyMessage,
          });
        }
      }
    },
    [mode]
  );

  // Enter Island from Lobby
  const handleEnter = useCallback(
    async ({ mode: chosenMode, playerCount, roomCode: code, players: setupPlayers }) => {
      setMode(chosenMode);
      setRoomCode(code);

      if (chosenMode === 'online') {
        return new Promise((resolve) => {
          const socket = io({
            transports: ['websocket', 'polling'],
            timeout: 4500,
          });
          socketRef.current = socket;

          const timeoutId = setTimeout(() => {
            socket.disconnect();
            resolve({ error: 'Multiplayer server is not running yet. Run "npm run server" or use Local 2–3 Players mode!' });
          }, 4000);

          socket.on('connect', () => {
            socket.emit(
              'room:join',
              {
                roomCode: code,
                maxPlayers: playerCount,
                name: setupPlayers[0].name,
                gender: setupPlayers[0].gender,
              },
              (ack) => {
                clearTimeout(timeoutId);
                if (!ack || !ack.ok) {
                  resolve({ error: ack?.error || 'Could not join room.' });
                  return;
                }
                setPlayers(ack.state.players);
                setActivePlayerId(ack.player.id);
                setEntered(true);
                if (audioRef.current) {
                  audioRef.current.play().catch(() => {});
                }
                resolve({ ok: true });
              }
            );
          });

          socket.on('connect_error', () => {
            clearTimeout(timeoutId);
            socket.disconnect();
            resolve({ error: 'Multiplayer server not reachable. Start it with "npm run server" or pick Local mode!' });
          });

          socket.on('room:state', (state) => {
            if (state?.players) {
              setPlayers(state.players);
            }
          });

          socket.on('player:moved', (moved) => {
            const list = playersRef.current;
            const target = list.find((p) => p.id === moved.id);
            if (target) {
              target.position = moved.position;
              target.rotation = moved.rotation;
              target.animation = moved.animation;
              target.zone = moved.zone;
            }
          });

          socket.on('couple:event', (ev) => {
            playLoveChime();
            const list = playersRef.current;
            const actor = list.find((p) => p.id === ev.actorId);
            const target = list.find((p) => p.id === ev.targetId);
            if (ev.type === 'release') {
              if (actor) actor.animation = 'idle';
              if (target) target.animation = 'idle';
            } else {
              if (actor) actor.animation = ev.type;
              if (target) target.animation = ev.type;
              const label =
                ev.type === 'kiss' ? 'shared a sweet kiss 💋' : ev.type === 'hug' ? 'shared a warm hug 🤗' : 'are holding hands 🤝';
              if (actor && target) flashBanner(`${actor.name} & ${target.name} ${label}`);
            }
          });

          socket.on('firecrackers:burst', (ev) => {
            setFireEvents((prev) => [
              ...prev.slice(-16),
              { id: `${ev.ts}-${Math.random()}`, position: ev.position, showSkyText: ev.showSkyText },
            ]);
          });

          socket.on('fireworks:finale', (ev) => {
            setFireEvents((prev) => [
              ...prev.slice(-16),
              { id: `${ev.ts}-finale`, finale: true },
            ]);
          });

          socket.on('music:update', (ev) => {
            if (ev?.url) {
              setSharedMusicUrl(ev.url);
              setSharedMusicBy(ev.by || 'Partner');
              setMusicPanelOpen(true);
              if (audioRef.current) audioRef.current.pause();
              flashBanner(`🎵 ${ev.by || 'Partner'} started a song!`, 3000);
            }
          });
        });
      }

      // Local Duo / Trio Mode
      const spawned = setupPlayers.map((p, idx) => ({
        id: `p${idx + 1}`,
        name: p.name,
        gender: p.gender,
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        position: idx === 0 ? [-0.75, 0, 15.8] : idx === 1 ? [0.75, 0, 15.8] : [0, 0, 17.3],
        rotation: Math.PI,
        animation: 'idle',
        zone: 'pier',
      }));
      setPlayers(spawned);
      setActivePlayerId('p1');
      setEntered(true);

      // Welcome crackers + "LOVE YOU BACCHA" in the sky!
      setTimeout(() => {
        flashBanner(`Welcome ${spawned.map((p) => p.name).join(' & ')} ✨`, 3600);
      }, 300);

      if (audioRef.current) {
        audioRef.current.play().catch(() => {});
      }
      return { ok: true };
    },
    [flashBanner, triggerFirecrackers]
  );

  // Periodic sync tick
  const handlePositionTick = useCallback(
    (me) => {
      if (mode === 'online' && socketRef.current) {
        socketRef.current.emit('player:update', {
          position: me.position,
          rotation: me.rotation,
          animation: me.animation,
          zone: me.zone,
        });
      }
    },
    [mode]
  );

  // Seat BOTH (all) characters on the Outdoor Cinema beanbags & auto-play video WITH audio!
  const startCinemaExperience = useCallback(() => {
    setCinemaActive(true);
    setSwingActive(false);
    setFerrisActive(false);
    setGalleryOpen(false);
    setOutroStage(null);

    playersRef.current.forEach((p, idx) => {
      const seat = CINEMA_SEATS[idx % CINEMA_SEATS.length];
      p.position = [seat[0], seat[1], seat[2]];
      p.rotation = CINEMA_FACE_SCREEN_ROT;
      p.animation = 'sit';
    });

    // Pause background song so the video's own embedded audio plays cleanly
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const vid = cinemaVideoRef.current;
    if (vid) {
      vid.muted = muted;
      const playPromise = vid.play();
      setCinemaPlaying(true);
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If browser blocks unmuted autoplay, fallback silently and tell user to tap Play/Unmute
          vid.muted = true;
          vid.play().catch(() => {});
          flashBanner('Tap "Unmute" button to hear the video audio 🔊', 4200);
        });
      }
    }

    flashBanner('🎬 Cozy Movie Time — Sit back & enjoy together! 💕', 3600);
  }, [flashBanner, muted]);

  const stopCinemaExperience = useCallback(() => {
    setCinemaActive(false);
    setCinemaPlaying(false);
    setCinemaOpen(false);
    cinemaCooldownRef.current = Date.now() + 6000;

    const vid = cinemaVideoRef.current;
    if (vid) {
      vid.pause();
    }

    // Resume background song if not muted
    if (audioRef.current && !muted) {
      audioRef.current.play().catch(() => {});
    }

    // Stand everyone up just outside the cinema trigger area
    const exitPos = cinemaLocalToWorld(0, 0, 4.3);
    playersRef.current.forEach((p, idx) => {
      p.position = [exitPos[0] + (idx - 0.5) * 0.9, 0, exitPos[2]];
      p.pitch = 0;
      p.animation = 'idle';
    });
    setPlayers([...playersRef.current]);
  }, [muted]);

  // Firecrackers now ONLY auto-burst inside the dedicated Firecrackers Zone ('deck')!
  // Stepping near the Outdoor Cinema zone auto-plays the video WITH audio AND sits BOTH characters!
  const handleZoneChange = useCallback(
    (zone) => {
      setActiveZone(zone);
      if (!zone) return;

      const now = Date.now();
      if (zone.id === 'deck') {
        const last = zoneCooldownRef.current[zone.id] || 0;
        if (now - last > 7500) {
          zoneCooldownRef.current[zone.id] = now;
          triggerFirecrackers([0, 0.4, -18.5], true, false, 'deck');
          flashBanner(`🎆 ${CONFIG.skyMessage} 💕`, 4200);
        }
      }

      if (zone.id === 'cinema' && !cinemaActiveRef.current && now > cinemaCooldownRef.current) {
        startCinemaExperience();
      }
    },
    [flashBanner, startCinemaExperience, triggerFirecrackers]
  );

  // Couple interactions: Kiss, Hug, Hold Hands, Release
  const handleCoupleAction = useCallback(
    (type, targetId) => {
      const list = playersRef.current;
      const me = list.find((p) => p.id === activePlayerId);
      const other = list.find((p) => p.id === targetId);
      if (!me || !other) return;

      if (type === 'release') {
        me.animation = 'idle';
        other.animation = 'idle';
        setActiveCoupleAction(null);
        setCoupleTargetId(null);
        if (mode === 'online' && socketRef.current) {
          socketRef.current.emit('couple:action', { type: 'release', targetId });
        }
        return;
      }

      playLoveChime();
      // Face each other smoothly
      const dx = other.position[0] - me.position[0];
      const dz = other.position[2] - me.position[2];
      const angle = Math.atan2(dx, dz);
      me.rotation = angle;
      other.rotation = angle + Math.PI;

      if (type === 'kiss' || type === 'hug') {
        // Bring slightly closer for cute contact!
        const midX = (me.position[0] + other.position[0]) / 2;
        const midZ = (me.position[2] + other.position[2]) / 2;
        const dist = type === 'kiss' ? 0.34 : 0.44;
        me.position[0] = midX - Math.sin(angle) * dist;
        me.position[2] = midZ - Math.cos(angle) * dist;
        other.position[0] = midX + Math.sin(angle) * dist;
        other.position[2] = midZ + Math.cos(angle) * dist;

        me.animation = type;
        other.animation = type;
        setActiveCoupleAction(type);
        setCoupleTargetId(targetId);

        flashBanner(
          type === 'kiss'
            ? `${me.name} 💋 ${other.name}`
            : `${me.name} 🤗 ${other.name}`
        );

        setTimeout(() => {
          if (me.animation === type) me.animation = 'idle';
          if (other.animation === type) other.animation = 'idle';
          setActiveCoupleAction((prev) => (prev === type ? null : prev));
        }, 3200);
      } else if (type === 'holdHands') {
        me.animation = 'holdHands';
        other.animation = 'holdHands';
        setActiveCoupleAction('holdHands');
        setCoupleTargetId(targetId);
        flashBanner(`${me.name} & ${other.name} holding hands 🤝`);
      }

      if (mode === 'online' && socketRef.current) {
        socketRef.current.emit('couple:action', { type, targetId });
      }
    },
    [activePlayerId, flashBanner, mode, triggerFirecrackers]
  );

  // Trigger zone-specific interactions
  const handleZoneAction = useCallback(
    (zoneId) => {
      const list = playersRef.current;
      const me = list.find((p) => p.id === activePlayerId);
      const other = list.find((p) => p.id !== activePlayerId);

      if (zoneId === 'heart' && other) {
        handleCoupleAction('hug', other.id);
      } else if (zoneId === 'cinema') {
        startCinemaExperience();
      } else if (zoneId === 'swing') {
        setSwingActive(true);
        setMusicPanelOpen(true); // Open Spotify/YouTube Music Player right at the Swing!
        const offsets = [-0.46, 0.46, 0];
        list.forEach((p, idx) => {
          const wp = getSwingSeatWorld(swingAngleRef.current || 0, offsets[idx % offsets.length]);
          p.position = [wp[0], wp[1], wp[2]];
          p.rotation = SWING_ROT_Y;
          p.pitch = swingAngleRef.current || 0;
          p.animation = 'sit';
        });
        flashBanner('🪑 Swing & Music — Paste any Spotify or YouTube song! 🎵', 3600);
      } else if (zoneId === 'gallery') {
        headYawRef.current = 0;
        headPitchRef.current = 0;
        setGalleryOpen(true);
        if (me) {
          me.position = [-0.6, 0.12, -1.5];
          me.rotation = Math.PI;
          me.animation = 'idle';
        }
        if (other) {
          other.position = [0.6, 0.12, -1.5];
          other.rotation = Math.PI;
          other.animation = 'idle';
        }
        flashBanner('🖼️ Drag or press Q/E/R/F to look around at all 6 photos!', 3800);
      } else if (zoneId === 'dance') {
        setDanceActive(true);
        setMusicPanelOpen(true); // Open Spotify/YouTube Music Player on the Dance Floor too!
        setSwingActive(false);
        setFerrisActive(false);
        setGalleryOpen(false);
        setOutroStage(null);
        list.forEach((p, idx) => {
          p.position = [-5.5 + (idx - 0.5) * 1.15, 0.1, -7.2];
          p.rotation = idx === 0 ? Math.PI * 0.4 : -Math.PI * 0.4;
          p.animation = 'dance';
        });
        flashBanner('💃 Dance Floor & Music — Pick any Spotify or YouTube song! 🎶', 3800);
      } else if (zoneId === 'ferris') {
        setFerrisActive(true);
        setMusicPanelOpen(true); // Open Spotify/YouTube Music Player on the Ferris Wheel too!
        const offsets = [-0.3, 0.3, 0];
        list.forEach((p, idx) => {
          const wp = getFerrisCabinWorld(ferrisAngleRef.current || 0, offsets[idx % offsets.length]);
          p.position = [wp[0], wp[1], wp[2]];
          p.rotation = FERRIS_ROT_Y;
          p.pitch = 0;
          p.animation = 'ferris';
        });
        flashBanner('🎡 Ferris Wheel & Music — Enjoy the ride under the moon! 🎵', 3600);
      } else if (zoneId === 'arch2027') {
        setLetterOpen(true);
      } else if (zoneId === 'deck') {
        setOutroStage('prompt');
      }
    },
    [activePlayerId, flashBanner, handleCoupleAction, startCinemaExperience, triggerFirecrackers]
  );

  // Switch controlled character in Local Duo/Trio mode
  const handleSwitchPlayer = useCallback(() => {
    const idx = players.findIndex((p) => p.id === activePlayerId);
    const next = players[(idx + 1) % players.length];
    if (next) {
      setActivePlayerId(next.id);
      flashBanner(`Now controlling ${next.name} ${next.gender === 'female' ? '♀' : '♂'}`, 2000);
    }
  }, [activePlayerId, flashBanner, players]);

  // Quick-jump to any zone from the Zones drawer
  const handleJumpToZone = useCallback(
    (zoneId) => {
      const zone = CONFIG.zones.find((z) => z.id === zoneId);
      if (!zone) return;
      if (zoneId === 'cinema') {
        cinemaCooldownRef.current = 0;
        startCinemaExperience();
        handleZoneChange(zone);
        return;
      }
      if (cinemaActiveRef.current) {
        stopCinemaExperience();
      }
      const list = playersRef.current;
      list.forEach((p, idx) => {
        p.position = [zone.position[0] + (idx - 0.5) * 0.9, 0, zone.position[2] + (idx === 2 ? 1.0 : 0.2)];
        p.animation = 'idle';
      });
      setSwingActive(false);
      setFerrisActive(false);
      setGalleryOpen(false);
      setDanceActive(false);
      setOutroStage(null);
      handleZoneChange(zone);
    },
    [handleZoneChange, startCinemaExperience, stopCinemaExperience]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setSfxMuted(next);
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      if (cinemaVideoRef.current) {
        cinemaVideoRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const coupleLabel =
    players.length >= 2 ? `${players[0].name} & ${players[1].name}` : players[0]?.name || 'My Love';
  const partnerName =
    players.find((p) => p.id !== activePlayerId)?.name || players[0]?.name || 'My Love';

  const cameraMode = outroStage === 'finale'
    ? 'outro'
    : outroStage === 'prompt'
    ? 'outroPrompt'
    : cinemaActive
    ? 'cinema'
    : galleryOpen
    ? 'gallery'
    : swingActive
    ? 'swing'
    : ferrisActive
    ? 'ferris'
    : danceActive
    ? 'dance'
    : 'follow';

  const showSpecialButton = galleryOpen || swingActive || ferrisActive || cinemaActive || danceActive;
  const specialButtonLabel = cinemaActive
    ? 'Stand Up & Leave Cinema'
    : galleryOpen
    ? 'Exit Gallery'
    : swingActive
    ? 'Exit Swing'
    : ferrisActive
    ? 'Exit Ferris Wheel'
    : 'Stop Dancing';

  function handleSpecialExit() {
    if (cinemaActive) {
      stopCinemaExperience();
      return;
    }
    const wasSwing = swingActive;
    const wasFerris = ferrisActive;
    const wasDance = danceActive;
    setGalleryOpen(false);
    setSwingActive(false);
    setFerrisActive(false);
    setDanceActive(false);
    playersRef.current.forEach((p, idx) => {
      p.pitch = 0;
      if (wasSwing) {
        p.position = [SWING_ORIGIN[0] + (idx - 0.5) * 1.0, 0, SWING_ORIGIN[2] + 2.4];
      } else if (wasFerris) {
        p.position = [FERRIS_ORIGIN[0] - 2.5 + (idx - 0.5) * 1.0, 0, FERRIS_ORIGIN[2] + 3.2];
      } else if (wasDance) {
        p.position = [-5.5 + (idx - 0.5) * 1.1, 0, -4.6];
      } else {
        p.position[1] = 0;
      }
      if (p.animation === 'sit' || p.animation === 'ferris' || p.animation === 'dance') p.animation = 'idle';
    });
    headPitchRef.current = 0;
    setPlayers([...playersRef.current]);
  }

  return (
    <div
      className="relative w-full h-full bg-[#09061a] overflow-hidden"
      onPointerDown={(e) => {
        if (e.target.tagName === 'CANVAS') {
          dragLookRef.current = { active: true, x: e.clientX, y: e.clientY };
        }
      }}
      onPointerMove={(e) => {
        if (!dragLookRef.current.active) return;
        const dx = e.clientX - dragLookRef.current.x;
        const dy = e.clientY - dragLookRef.current.y;
        dragLookRef.current.x = e.clientX;
        dragLookRef.current.y = e.clientY;
        headYawRef.current = headYawRef.current - dx * 0.007;
        headPitchRef.current = Math.max(-0.25, Math.min(0.82, headPitchRef.current - dy * 0.005));
      }}
      onPointerUp={() => {
        dragLookRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragLookRef.current.active = false;
      }}
    >
      {/* Background romantic song (optional — add /public/audio/our-song.mp3) */}
      <audio ref={audioRef} src={CONFIG.songUrl} loop preload="none" />

      {/* Managed Outdoor Cinema Video (with its own embedded audio, rendered directly on the 3D screen!) */}
      <video
        ref={(el) => {
          cinemaVideoRef.current = el;
          if (el && el !== cinemaVideoEl) setCinemaVideoEl(el);
        }}
        src={CONFIG.cinemaVideoUrl}
        playsInline
        loop
        preload="auto"
        crossOrigin="anonymous"
        className="hidden"
      />

      <Canvas camera={{ position: [0, 7.5, 22], fov: 50 }} dpr={[1, 1.75]}>
        <IslandWorld
          coupleLabel={coupleLabel}
          activeZone={activeZone?.id}
          galleryOpen={galleryOpen}
          cinemaOpen={cinemaOpen}
          cinemaVideoEl={cinemaVideoEl}
          cinemaPlaying={cinemaPlaying}
          swingOccupied={swingActive}
          danceActive={danceActive}
          swingAngleRef={swingAngleRef}
          ferrisAngleRef={ferrisAngleRef}
          photoTextures={photoTextures}
        />

        {players.map((p, idx) => {
          const riding = swingActive || ferrisActive;
          const headTarget = cinemaActive
            ? { yaw: idx === 0 ? 0.14 : idx === 1 ? -0.14 : 0, pitch: -0.22 }
            : null;
          return (
            <ChibiAvatar
              key={p.id}
              position={p.position}
              rotation={p.rotation}
              pitch={p.pitch || 0}
              gender={p.gender}
              name={p.name}
              animation={p.animation}
              accentColor={p.color}
              isSelf={p.id === activePlayerId}
              headTarget={headTarget}
              headYawRef={p.id === activePlayerId && !riding && !cinemaActive && !danceActive ? headYawRef : null}
              headPitchRef={p.id === activePlayerId && !riding && !cinemaActive && !danceActive ? headPitchRef : null}
              snapImmediate={riding}
            />
          );
        })}

        <Firecrackers events={fireEvents} skyMessage={CONFIG.skyMessage} />

        <SceneRig
          entered={entered}
          playersRef={playersRef}
          activePlayerId={activePlayerId}
          joystickRef={joystickRef}
          keysRef={keysRef}
          cameraMode={cameraMode}
          swingAngleRef={swingAngleRef}
          ferrisAngleRef={ferrisAngleRef}
          headYawRef={headYawRef}
          headPitchRef={headPitchRef}
          lookingAtSky={lookingAtSky}
          skyPeekUntilRef={skyPeekUntilRef}
          onPositionTick={handlePositionTick}
          onActiveZoneChange={handleZoneChange}
          onNearbyPlayerChange={setNearbyPlayer}
          coupleState={{ active: activeCoupleAction, targetId: coupleTargetId }}
        />

        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.0} intensity={0.72} />
        </EffectComposer>
      </Canvas>

      {/* Lobby Setup Overlay */}
      {!entered && <Lobby onEnter={handleEnter} />}

      {/* Gameplay HUD with Virtual Joystick + Kiss/Hug/Hold Hands + Firecrackers */}
      {entered && !letterOpen && !cinemaOpen && outroStage !== 'finale' && (
        <HUD
          mode={mode}
          roomCode={roomCode}
          players={players}
          activePlayerId={activePlayerId}
          activeZoneObj={activeZone}
          nearbyPlayer={nearbyPlayer}
          activeCoupleAction={activeCoupleAction}
          muted={muted}
          onToggleMute={handleToggleMute}
          onJoystickMove={(x, y) => {
            joystickRef.current.x = x;
            joystickRef.current.y = y;
          }}
          onCoupleAction={handleCoupleAction}
          onZoneAction={handleZoneAction}
          onSwitchPlayer={handleSwitchPlayer}
          onJumpToZone={handleJumpToZone}
          onFireCrackerNow={() => {
            handleJumpToZone('deck');
            triggerFirecrackers([0, 0.4, -18.5], true, false, 'deck');
            flashBanner(`🎆 ${CONFIG.skyMessage} 💕`, 4000);
          }}
          lookingAtSky={lookingAtSky}
          onToggleSkyLook={() => {
            setLookingAtSky((prev) => {
              const next = !prev;
              if (!next) {
                headPitchRef.current = 0;
                headYawRef.current = 0;
              }
              return next;
            });
          }}
          onToggleMusic={() => setMusicPanelOpen((v) => !v)}
          showSpecialButton={showSpecialButton}
          specialButtonLabel={specialButtonLabel}
          onSpecialAction={handleSpecialExit}
          coupleBanner={coupleBanner}
        />
      )}

      <LoveLetterModal
        open={letterOpen}
        onClose={() => setLetterOpen(false)}
        partnerName={partnerName}
      />

      <CinemaModal
        open={cinemaOpen}
        onClose={() => setCinemaOpen(false)}
        coupleLabel={coupleLabel}
      />

      <OutroOverlay
        stage={outroStage}
        partnerName={partnerName}
        onLaunchFinale={() => {
          setOutroStage('finale');
          triggerFirecrackers([0, 0.4, -18], true, true, 'deck');
        }}
        onReturn={() => setOutroStage(null)}
      />

      {/* Swing / Island Spotify + YouTube Music Player (Zero local MP3 needed, synced across multiplayer!) */}
      {entered && (
        <SwingMusicPanel
          open={musicPanelOpen}
          onClose={() => setMusicPanelOpen(false)}
          sharedUrl={sharedMusicUrl}
          sharedBy={sharedMusicBy}
          onShareUrl={(url) => {
            const myName = players.find((p) => p.id === activePlayerId)?.name || 'You';
            setSharedMusicUrl(url);
            setSharedMusicBy(myName);
            if (audioRef.current) audioRef.current.pause();
            if (mode === 'online' && socketRef.current) {
              socketRef.current.emit('music:set', { url, by: myName });
            }
          }}
        />
      )}
    </div>
  );
}
