import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function ChibiAvatar({
  position = [0, 0, 0],
  rotation = 0,
  gender = 'male',
  name = 'Love',
  animation = 'idle',
  accentColor = '#ff6fb5',
  isSelf = false,
}) {
  const rootRef = useRef();
  const bodyRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const heartsRef = useRef();

  const isFemale = gender === 'female';
  const skinColor = isFemale ? '#ffd9c2' : '#f5c7a9';
  const hairColor = isFemale ? '#1f1224' : '#24181e';
  const topColor = isFemale ? '#ff7ab8' : '#7b61ff';
  const bottomColor = isFemale ? '#ffe6f2' : '#1f2937';

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!rootRef.current) return;

    // Smooth position & rotation interpolation for remote / walking updates
    rootRef.current.position.x += (position[0] - rootRef.current.position.x) * Math.min(1, delta * 12);
    rootRef.current.position.y += (position[1] - rootRef.current.position.y) * Math.min(1, delta * 12);
    rootRef.current.position.z += (position[2] - rootRef.current.position.z) * Math.min(1, delta * 12);

    // Shortest angle lerp
    let diff = rotation - rootRef.current.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    rootRef.current.rotation.y += diff * Math.min(1, delta * 12);

    if (!bodyRef.current || !headRef.current || !leftArmRef.current || !rightArmRef.current || !leftLegRef.current || !rightLegRef.current) {
      return;
    }

    // Reset baseline
    bodyRef.current.position.y = 0;
    bodyRef.current.rotation.set(0, 0, 0);
    headRef.current.rotation.set(0, 0, 0);
    leftArmRef.current.rotation.set(0, 0, 0.18);
    rightArmRef.current.rotation.set(0, 0, -0.18);
    leftLegRef.current.rotation.set(0, 0, 0);
    rightLegRef.current.rotation.set(0, 0, 0);

    if (animation === 'walk') {
      const s = Math.sin(t * 10);
      bodyRef.current.position.y = Math.abs(Math.sin(t * 10)) * 0.09;
      leftLegRef.current.rotation.x = s * 0.6;
      rightLegRef.current.rotation.x = -s * 0.6;
      leftArmRef.current.rotation.x = -s * 0.5;
      rightArmRef.current.rotation.x = s * 0.5;
    } else if (animation === 'hug') {
      bodyRef.current.position.y = Math.sin(t * 4) * 0.04;
      bodyRef.current.rotation.x = 0.12;
      leftArmRef.current.rotation.set(-1.15, 0, 0.45);
      rightArmRef.current.rotation.set(-1.15, 0, -0.45);
      headRef.current.rotation.z = Math.sin(t * 2.5) * 0.08;
    } else if (animation === 'kiss') {
      bodyRef.current.position.y = Math.abs(Math.sin(t * 3.5)) * 0.05;
      bodyRef.current.rotation.x = 0.22;
      headRef.current.rotation.x = -0.14;
      headRef.current.rotation.z = Math.sin(t * 2) * 0.08;
      leftArmRef.current.rotation.set(-0.9, 0, 0.35);
      rightArmRef.current.rotation.set(-0.9, 0, -0.35);
    } else if (animation === 'holdHands') {
      const s = Math.sin(t * 5);
      bodyRef.current.position.y = Math.abs(s) * 0.04;
      leftArmRef.current.rotation.set(-0.35, 0, 0.55);
      rightArmRef.current.rotation.set(-0.35, 0, -0.55);
      headRef.current.rotation.z = Math.sin(t * 2) * 0.06;
    } else if (animation === 'dance') {
      bodyRef.current.position.y = Math.abs(Math.sin(t * 8)) * 0.16;
      bodyRef.current.rotation.y = Math.sin(t * 4) * 0.35;
      bodyRef.current.rotation.z = Math.sin(t * 4) * 0.12;
      leftArmRef.current.rotation.set(Math.sin(t * 8) * 1.1 - 1.1, 0, 0.55);
      rightArmRef.current.rotation.set(-Math.sin(t * 8) * 1.1 - 1.1, 0, -0.55);
      leftLegRef.current.rotation.x = Math.sin(t * 8) * 0.4;
      rightLegRef.current.rotation.x = -Math.sin(t * 8) * 0.4;
    } else if (animation === 'sit' || animation === 'ferris') {
      bodyRef.current.position.y = -0.18;
      leftLegRef.current.rotation.x = -1.35;
      rightLegRef.current.rotation.x = -1.35;
      leftArmRef.current.rotation.x = -0.45;
      rightArmRef.current.rotation.x = -0.45;
    } else {
      // Gentle idle breathing
      bodyRef.current.position.y = Math.sin(t * 2.4 + (isFemale ? 1 : 0)) * 0.03;
      headRef.current.rotation.y = Math.sin(t * 1.1) * 0.08;
    }

    if (heartsRef.current) {
      heartsRef.current.rotation.y = t * 1.8;
      heartsRef.current.position.y = 1.9 + Math.sin(t * 4) * 0.12;
    }
  });

  const showHearts = animation === 'hug' || animation === 'kiss' || animation === 'holdHands';

  return (
    <group ref={rootRef} position={position} rotation={[0, rotation, 0]}>
      {/* Soft ground glow ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.38, 0.5, 24]} />
        <meshBasicMaterial
          color={isSelf ? '#ff79c6' : accentColor}
          transparent
          opacity={isSelf ? 0.65 : 0.35}
        />
      </mesh>

      <group ref={bodyRef}>
        {/* Legs */}
        <group ref={leftLegRef} position={[-0.14, 0.42, 0]}>
          <mesh position={[0, -0.21, 0]}>
            <capsuleGeometry args={[0.095, 0.22, 6, 10]} />
            <meshStandardMaterial color={isFemale ? skinColor : bottomColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.39, 0.05]}>
            <boxGeometry args={[0.17, 0.1, 0.24]} />
            <meshStandardMaterial color={isFemale ? '#ff5fa2' : '#f8fafc'} roughness={0.5} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.14, 0.42, 0]}>
          <mesh position={[0, -0.21, 0]}>
            <capsuleGeometry args={[0.095, 0.22, 6, 10]} />
            <meshStandardMaterial color={isFemale ? skinColor : bottomColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.39, 0.05]}>
            <boxGeometry args={[0.17, 0.1, 0.24]} />
            <meshStandardMaterial color={isFemale ? '#ff5fa2' : '#f8fafc'} roughness={0.5} />
          </mesh>
        </group>

        {/* Torso / Dress or Hoodie */}
        <mesh position={[0, 0.72, 0]}>
          <capsuleGeometry args={[0.24, 0.28, 8, 12]} />
          <meshStandardMaterial color={topColor} roughness={0.5} />
        </mesh>

        {isFemale && (
          <mesh position={[0, 0.48, 0]}>
            <coneGeometry args={[0.34, 0.34, 16]} />
            <meshStandardMaterial color="#ffb3d9" roughness={0.45} />
          </mesh>
        )}

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.29, 0.86, 0]}>
          <mesh position={[0, -0.18, 0]}>
            <capsuleGeometry args={[0.075, 0.2, 6, 10]} />
            <meshStandardMaterial color={topColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.33, 0]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.5} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.29, 0.86, 0]}>
          <mesh position={[0, -0.18, 0]}>
            <capsuleGeometry args={[0.075, 0.2, 6, 10]} />
            <meshStandardMaterial color={topColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.33, 0]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.5} />
          </mesh>
        </group>

        {/* Head */}
        <group ref={headRef} position={[0, 1.24, 0]}>
          <mesh>
            <sphereGeometry args={[0.34, 18, 18]} />
            <meshStandardMaterial color={skinColor} roughness={0.5} />
          </mesh>

          {/* Hair */}
          <mesh position={[0, 0.09, -0.04]}>
            <sphereGeometry args={[0.355, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={hairColor} roughness={0.7} />
          </mesh>

          {isFemale ? (
            <>
              {/* Long flowing back hair */}
              <mesh position={[0, -0.16, -0.16]}>
                <capsuleGeometry args={[0.26, 0.34, 8, 12]} />
                <meshStandardMaterial color={hairColor} roughness={0.7} />
              </mesh>
              {/* Cute pink bow */}
              <mesh position={[0.2, 0.3, 0.1]} rotation={[0, 0, -0.4]}>
                <boxGeometry args={[0.16, 0.08, 0.08]} />
                <meshStandardMaterial color="#ff5fb2" emissive="#ff5fb2" emissiveIntensity={0.6} />
              </mesh>
            </>
          ) : (
            <>
              {/* Styled front quiff / hair tuft */}
              <mesh position={[0, 0.28, 0.16]} rotation={[0.4, 0, 0]}>
                <boxGeometry args={[0.36, 0.12, 0.24]} />
                <meshStandardMaterial color={hairColor} roughness={0.75} />
              </mesh>
              {/* Subtle glowing hoodie stripe */}
              <mesh position={[0, -0.34, 0.2]}>
                <boxGeometry args={[0.08, 0.08, 0.05]} />
                <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={0.8} />
              </mesh>
            </>
          )}

          {/* Eyes */}
          <mesh position={[-0.11, 0.0, 0.3]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshBasicMaterial color="#180d22" />
          </mesh>
          <mesh position={[0.11, 0.0, 0.3]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshBasicMaterial color="#180d22" />
          </mesh>

          {/* Eye sparkles */}
          <mesh position={[-0.1, 0.018, 0.338]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.12, 0.018, 0.338]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Rosy blush cheeks */}
          <mesh position={[-0.2, -0.07, 0.26]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color="#ff85b3" transparent opacity={0.65} />
          </mesh>
          <mesh position={[0.2, -0.07, 0.26]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color="#ff85b3" transparent opacity={0.65} />
          </mesh>
        </group>
      </group>

      {/* Floating couple hearts for Kiss / Hug / Hold Hands */}
      {showHearts && (
        <group ref={heartsRef} position={[0, 1.9, 0]}>
          {[0, 1, 2].map((i) => {
            const angle = (i * Math.PI * 2) / 3;
            return (
              <mesh key={i} position={[Math.cos(angle) * 0.35, i * 0.1, Math.sin(angle) * 0.35]}>
                <sphereGeometry args={[0.08, 10, 10]} />
                <meshBasicMaterial color={animation === 'kiss' ? '#ff2e7a' : '#ff85c2'} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Floating Name Tag */}
      <Html position={[0, 1.88, 0]} center distanceFactor={11} style={{ pointerEvents: 'none' }}>
        <div
          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide whitespace-nowrap border"
          style={{
            background: isSelf ? 'rgba(255, 79, 158, 0.82)' : 'rgba(18, 12, 42, 0.76)',
            borderColor: isSelf ? 'rgba(255,255,255,0.6)' : 'rgba(255, 160, 220, 0.38)',
            color: '#fff',
            boxShadow: isSelf ? '0 0 12px rgba(255,95,178,0.65)' : '0 2px 8px rgba(0,0,0,0.4)',
          }}
        >
          {name} {isFemale ? '♀' : '♂'}
        </div>
      </Html>
    </group>
  );
}
