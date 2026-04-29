import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Blended 3D Avatar component using a procedural mock character
function BlendedAvatar({ isAnimating }) {
  const groupRef = useRef();
  
  const leftArm = useRef();
  const rightArm = useRef();
  const leftForeArm = useRef();
  const rightForeArm = useRef();
  const head = useRef();
  const torso = useRef();

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    if (isAnimating) {
      // Simple sign language-like arm movement using sine waves
      if (leftArm.current) leftArm.current.rotation.z = Math.sin(time * 5) * 0.5 - 0.5;
      if (rightArm.current) rightArm.current.rotation.z = Math.cos(time * 5) * 0.5 + 0.5;
      if (leftForeArm.current) leftForeArm.current.rotation.x = Math.abs(Math.sin(time * 4)) * 0.5;
      if (rightForeArm.current) rightForeArm.current.rotation.x = Math.abs(Math.cos(time * 3)) * 0.5;
    } else {
      // Return to perfectly still idle (A-pose)
      if (leftArm.current) leftArm.current.rotation.z = THREE.MathUtils.lerp(leftArm.current.rotation.z, -0.5, 0.1);
      if (rightArm.current) rightArm.current.rotation.z = THREE.MathUtils.lerp(rightArm.current.rotation.z, 0.5, 0.1);
      if (leftForeArm.current) leftForeArm.current.rotation.x = THREE.MathUtils.lerp(leftForeArm.current.rotation.x, 0, 0.1);
      if (rightForeArm.current) rightForeArm.current.rotation.x = THREE.MathUtils.lerp(rightForeArm.current.rotation.x, 0, 0.1);
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.5, 0]} scale={[1.8, 1.8, 1.8]}>
      {/* Torso */}
      <mesh position={[0, 1.2, 0]} ref={torso}>
        <boxGeometry args={[0.5, 0.8, 0.25]} />
        <meshStandardMaterial color="#2c3e50" />
      </mesh>
      
      {/* Head Group */}
      <group position={[0, 1.8, 0]} ref={head}>
        {/* Base Head */}
        <mesh>
          <sphereGeometry args={[0.2, 32, 32]} />
          <meshStandardMaterial color="#e0ac69" />
        </mesh>

        {/* Left Eye */}
        <group position={[-0.07, 0.04, 0.16]}>
          <mesh>
            <sphereGeometry args={[0.03, 16, 16]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <sphereGeometry args={[0.015, 16, 16]} />
            <meshStandardMaterial color="#000000" />
          </mesh>
        </group>

        {/* Right Eye */}
        <group position={[0.07, 0.04, 0.16]}>
          <mesh>
            <sphereGeometry args={[0.03, 16, 16]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <sphereGeometry args={[0.015, 16, 16]} />
            <meshStandardMaterial color="#000000" />
          </mesh>
        </group>

        {/* Nose */}
        <mesh position={[0, -0.02, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.02, 0.06, 16]} />
          <meshStandardMaterial color="#c89255" />
        </mesh>

        {/* Left Ear */}
        <mesh position={[-0.2, 0, 0]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial color="#e0ac69" />
        </mesh>

        {/* Right Ear */}
        <mesh position={[0.2, 0, 0]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial color="#e0ac69" />
        </mesh>
      </group>
      
      {/* Left Arm (User's left) */}
      <group position={[-0.35, 1.5, 0]} ref={leftArm}>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.06, 0.05, 0.4]} />
          <meshStandardMaterial color="#34495e" />
        </mesh>
        <group position={[0, -0.4, 0]} ref={leftForeArm}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.05, 0.04, 0.4]} />
            <meshStandardMaterial color="#e0ac69" />
          </mesh>
        </group>
      </group>

      {/* Right Arm (User's right) */}
      <group position={[0.35, 1.5, 0]} ref={rightArm}>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.06, 0.05, 0.4]} />
          <meshStandardMaterial color="#34495e" />
        </mesh>
        <group position={[0, -0.4, 0]} ref={rightForeArm}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.05, 0.04, 0.4]} />
            <meshStandardMaterial color="#e0ac69" />
          </mesh>
        </group>
      </group>

      {/* Legs */}
      <mesh position={[-0.15, 0.4, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.8]} />
        <meshStandardMaterial color="#2980b9" />
      </mesh>
      <mesh position={[0.15, 0.4, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.8]} />
        <meshStandardMaterial color="#2980b9" />
      </mesh>
    </group>
  );
}


function App() {
  const [inputText, setInputText] = useState('');
  const [recognizing, setRecognizing] = useState(false);
  const [status, setStatus] = useState('Idle');
  const [isAnimating, setIsAnimating] = useState(false);
  
  const videoRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    // Setup WebSocket
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'ws://localhost:8000/ws';
    const connectWebSocket = () => {
      try {
        wsRef.current = new WebSocket(backendUrl);
        
        wsRef.current.onopen = () => {
          console.log('Connected to backend WebSocket');
        };

        wsRef.current.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.status === 'fbx_generating') {
            setStatus('Generating Avatar Animation...');
            setIsAnimating(true);
            
            // Stop animating after 3 seconds for demo purposes
            setTimeout(() => {
              setIsAnimating(false);
              setStatus('Idle');
            }, 3000);

            if (data.gloss) {
              setInputText(data.gloss);
            }
          }
        };

        wsRef.current.onclose = () => {
          console.log('WebSocket closed, attempting to reconnect...');
          setTimeout(connectWebSocket, 3000);
        };
      } catch (err) {
        console.error('WebSocket connection error:', err);
      }
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setRecognizing(true);
        setStatus('Recognizing Sign...');
        // Mock recognition after 2 seconds
        setTimeout(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            // Mock sending video frame data
            wsRef.current.send(JSON.stringify({ type: 'video_frame', data: [] }));
          }
        }, 2000);
      }
    } catch (err) {
      console.error("Error accessing webcam:", err);
    }
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && inputText) {
      setStatus('Translating Text to ISL Grammar...');
      wsRef.current.send(JSON.stringify({ type: 'text_input', data: inputText }));
    } else if (wsRef.current && wsRef.current.readyState !== WebSocket.OPEN) {
      setStatus('Backend connection failed. Is it running?');
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>ISL Bidirectional System (Marc Avatar)</h1>
        <p className="status">Status: {status}</p>
      </header>

      <main className="main-content">
        <section className="input-section">
          <div className="camera-container">
            <h3>Sign-to-Text Recognition</h3>
            <video ref={videoRef} autoPlay playsInline muted className="video-preview"></video>
            <button onClick={startWebcam} disabled={recognizing} className="btn primary">
              {recognizing ? 'Camera Active' : 'Start Webcam'}
            </button>
          </div>

          <div className="text-container">
            <h3>Text-to-Sign Engine</h3>
            <form onSubmit={handleTextSubmit}>
              <input 
                type="text" 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type to translate to sign..."
                className="text-input"
              />
              <button type="submit" className="btn secondary">Translate to Avatar</button>
            </form>
          </div>
        </section>

        <section className="avatar-section" style={{ height: '500px', position: 'relative' }}>
          <h3>Real-time 3D Avatar Rendering</h3>
          <div className="canvas-container" style={{ width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }}>
            <Canvas orthographic camera={{ position: [0, 1, 5], zoom: 120 }}>
              <ambientLight intensity={0.5} />
              <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
              <Environment preset="city" />
              <BlendedAvatar isAnimating={isAnimating} />
              <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
              <ContactShadows position={[0, -1, 0]} opacity={0.5} scale={10} blur={2} far={4} />
            </Canvas>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
