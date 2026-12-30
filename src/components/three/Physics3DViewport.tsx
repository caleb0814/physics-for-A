import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type Scene3DMode = 'projectile3d' | 'inclined3d' | 'lattice3d' | 'polarisation3d';
export type CameraPreset = 'iso' | 'front' | 'top';

export interface Physics3DParams {
  speed?: number;
  angle?: number;
  drag?: boolean;
  slopeAngle?: number;
  frictionMu?: number;
  strainPct?: number;
  polariserAngle?: number;
  waveFreq?: number;
}

interface Physics3DViewportProps {
  mode: Scene3DMode;
  params: Physics3DParams;
  playing: boolean;
  autoRotate?: boolean;
  cameraPreset?: CameraPreset;
  cameraTrigger?: number;
  heightClass?: string;
}

const MAISON = {
  backdrop: 0xf6f2ea,
  travertine: 0xf9f6ef,
  travertineSide: 0xe6decb,
  champagneGold: 0xc9a259,
  warmBrass: 0xb68b40,
  obsidian: 0x221f1c,
  orangeLacquer: 0xd9531e,
  prussianLacquer: 0x1c3d63,
  forestLacquer: 0x255940,
  oxbloodLacquer: 0x8f2929,
  parchmentLine: 0xc7bba3,
};

/**
 * Machined Swiss-horology style tapered 3D vector needle (replaces clunky default cones).
 */
function createPrecisionNeedle(
  dir: THREE.Vector3,
  origin: THREE.Vector3,
  length: number,
  color: number,
  thickness: number = 0.024
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.05, length);
  const headLen = Math.min(0.24, safeLen * 0.3);
  const shaftLen = Math.max(0.02, safeLen - headLen);

  const lacquerMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });

  const brassCollarMat = new THREE.MeshStandardMaterial({
    color: MAISON.champagneGold,
    roughness: 0.22,
    metalness: 0.88,
  });

  // Tapered shaft
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness * 0.85, thickness, shaftLen, 16),
    lacquerMat
  );
  shaft.position.y = shaftLen / 2;
  shaft.castShadow = true;

  // Fine gold collar ring before arrowhead
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(thickness * 1.45, thickness * 0.35, 10, 20),
    brassCollarMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = shaftLen;

  // Sleek tapered spearhead
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(thickness * 2.35, headLen, 20),
    lacquerMat
  );
  head.position.y = shaftLen + headLen / 2;
  head.castShadow = true;

  group.add(shaft, collar, head);
  group.position.copy(origin);

  const normDir = dir.clone().normalize();
  if (normDir.lengthSq() > 0.0001) {
    const up = new THREE.Vector3(0, 1, 0);
    if (normDir.dot(up) < -0.999) {
      group.rotation.z = Math.PI;
    } else {
      group.quaternion.setFromUnitVectors(up, normDir);
    }
  }
  return group;
}

/**
 * Circular Travertine Marble & Brushed Champagne-Gold Watch-Dial Museum Plinth.
 * Completely eliminates harsh grey horizons and ugly GridHelpers!
 */
function createMaisonPedestal(): THREE.Group {
  const pedestal = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: MAISON.travertine,
    roughness: 0.72,
    metalness: 0.04,
  });
  const bevelMat = new THREE.MeshStandardMaterial({
    color: MAISON.travertineSide,
    roughness: 0.65,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: MAISON.champagneGold,
    roughness: 0.22,
    metalness: 0.9,
  });
  const inkMat = new THREE.MeshStandardMaterial({
    color: MAISON.parchmentLine,
    roughness: 0.5,
    metalness: 0.35,
  });

  // Main circular alabaster/travertine disc
  const mainDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(4.05, 4.18, 0.22, 80),
    [bevelMat, stoneMat, bevelMat]
  );
  mainDisc.position.y = -0.11;
  mainDisc.receiveShadow = true;
  mainDisc.castShadow = true;
  pedestal.add(mainDisc);

  // Stepped lower obsidian shadow plinth
  const baseFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(3.85, 3.92, 0.08, 72),
    new THREE.MeshStandardMaterial({
      color: MAISON.obsidian,
      roughness: 0.38,
      metalness: 0.45,
    })
  );
  baseFoot.position.y = -0.26;
  pedestal.add(baseFoot);

  // Outer brushed champagne-gold rim bezel
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.05, 0.028, 16, 120),
    goldMat
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.002;
  pedestal.add(outerRim);

  // Inner watch-dial engraved concentric gold rings
  const dialRing1 = new THREE.Mesh(
    new THREE.RingGeometry(3.52, 3.545, 96),
    goldMat
  );
  dialRing1.rotation.x = -Math.PI / 2;
  dialRing1.position.y = 0.003;
  pedestal.add(dialRing1);

  const dialRing2 = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.115, 80),
    inkMat
  );
  dialRing2.rotation.x = -Math.PI / 2;
  dialRing2.position.y = 0.003;
  pedestal.add(dialRing2);

  // 24 delicate horology compass tick marks around outer dial
  const tickGeoMajor = new THREE.BoxGeometry(0.018, 0.004, 0.16);
  const tickGeoMinor = new THREE.BoxGeometry(0.01, 0.004, 0.085);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const tick = new THREE.Mesh(isMajor ? tickGeoMajor : tickGeoMinor, isMajor ? goldMat : inkMat);
    const r = isMajor ? 3.74 : 3.77;
    tick.position.set(Math.sin(a) * r, 0.004, Math.cos(a) * r);
    tick.rotation.y = a;
    pedestal.add(tick);
  }

  // Soft seamless shadow catcher beneath pedestal
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.ShadowMaterial({ opacity: 0.12 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -0.301;
  shadowFloor.receiveShadow = true;
  pedestal.add(shadowFloor);

  return pedestal;
}

/**
 * Delicate floating champagne-gold gallery dust motes inside the 3D scene.
 */
function createFloatingGoldDust(count: number = 95): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 1.4 + Math.random() * 4.2;
    const theta = Math.random() * Math.PI * 2;
    const y = 0.25 + Math.random() * 3.8;
    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xc9a259,
    size: 0.045,
    transparent: true,
    opacity: 0.42,
    sizeAttenuation: true,
    depthWrite: false,
  });

  return new THREE.Points(geo, mat);
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

export const Physics3DViewport: React.FC<Physics3DViewportProps> = ({
  mode,
  params,
  playing,
  autoRotate = false,
  cameraPreset = 'iso',
  cameraTrigger = 0,
  heightClass = 'h-[400px]',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  const paramsRef = useRef<Physics3DParams>(params);
  const playingRef = useRef<boolean>(playing);
  const autoRotateRef = useRef<boolean>(autoRotate);

  paramsRef.current = params;
  playingRef.current = playing;
  autoRotateRef.current = autoRotate;

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (cameraPreset === 'iso') {
      cam.position.set(5.4, 3.6, 6.4);
      ctrl.target.set(0, 1.15, 0);
    } else if (cameraPreset === 'front') {
      cam.position.set(0, 1.85, 8.2);
      ctrl.target.set(0, 1.15, 0);
    } else if (cameraPreset === 'top') {
      cam.position.set(0.01, 9.2, 0.01);
      ctrl.target.set(0, 0.6, 0);
    }
    ctrl.update();
  }, [cameraPreset, cameraTrigger, mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(200, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(MAISON.backdrop);
    scene.fog = new THREE.Fog(MAISON.backdrop, 12.5, 24);

    // Studio HDRI reflections via RoomEnvironment -> makes brass, lacquer & crystal look truly luxurious!
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(5.4, 3.6, 6.4);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.minDistance = 4.2;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 1.15, 0);
    controls.update();
    controlsRef.current = controls;

    // Warm Gallery Three-Point Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xeae1cf, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.45);
    keyLight.position.set(6.5, 10.5, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 3;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3f6fa, 0.42);
    fillLight.position.set(-7, 4.5, -5);
    scene.add(fillLight);

    // Sculpted Travertine & Gold Watch-Dial Plinth
    const pedestal = createMaisonPedestal();
    scene.add(pedestal);

    // Ambient floating champagne-gold gallery dust
    const goldDust = createFloatingGoldDust(90);
    scene.add(goldDust);

    const exhibitGroup = new THREE.Group();
    scene.add(exhibitGroup);

    // Shared luxury materials
    const champagneGoldMat = new THREE.MeshStandardMaterial({
      color: MAISON.champagneGold,
      roughness: 0.2,
      metalness: 0.9,
    });
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: MAISON.obsidian,
      roughness: 0.26,
      metalness: 0.3,
      clearcoat: 0.6,
    });
    const orangeEnamelMat = new THREE.MeshPhysicalMaterial({
      color: MAISON.orangeLacquer,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    let updateScene: (dt: number, elapsed: number) => void = () => {};

    // =========================================================================
    // SCENE I: 3D PROJECTILE SCULPTURE & EQUAL-TIME GOLDEN PEARLS
    // =========================================================================
    if (mode === 'projectile3d') {
      const launchX = -2.95;

      // Precision brass & obsidian launch astrolabe base
      const launchBase = new THREE.Group();
      launchBase.position.set(launchX, 0.01, 0);
      const baseFoot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, 0.14, 32),
        obsidianMat
      );
      baseFoot.position.y = 0.07;
      baseFoot.castShadow = true;
      baseFoot.receiveShadow = true;
      const baseGoldRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.022, 12, 48),
        champagneGoldMat
      );
      baseGoldRing.rotation.x = Math.PI / 2;
      baseGoldRing.position.y = 0.14;

      // Engraved brass quarter-protractor arc showing launch elevation
      const protractorArc = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.62, 40, 1, 0, Math.PI / 2),
        champagneGoldMat
      );
      protractorArc.material.side = THREE.DoubleSide;
      protractorArc.position.set(0, 0.16, 0);

      // Sleek inlaid brass horizontal range track on marble
      const rangeTrack = new THREE.Mesh(
        new THREE.BoxGeometry(6.1, 0.012, 0.06),
        champagneGoldMat
      );
      rangeTrack.position.set(3.05, 0.006, 0);
      launchBase.add(baseFoot, baseGoldRing, protractorArc, rangeTrack);
      exhibitGroup.add(launchBase);

      // Glossy Hermès Orange lacquered enamel projectile orb
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 36, 36), orangeEnamelMat);
      ball.castShadow = true;
      exhibitGroup.add(ball);

      // Subtle brass equator ring around projectile orb
      const ballRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.215, 0.014, 12, 40),
        champagneGoldMat
      );
      ball.add(ballRing);

      // Precision brass ground shadow reticle
      const groundReticle = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.155, 32),
        champagneGoldMat
      );
      groundReticle.material.side = THREE.DoubleSide;
      groundReticle.rotation.x = -Math.PI / 2;
      groundReticle.position.y = 0.014;
      exhibitGroup.add(groundReticle);

      const curveGroup = new THREE.Group();
      const dynGroup = new THREE.Group();
      exhibitGroup.add(curveGroup, dynGroup);

      let simT = 0;
      let cachedKey = '';
      const g = 9.81;

      updateScene = (dt: number) => {
        const u = paramsRef.current.speed ?? 24;
        const deg = paramsRef.current.angle ?? 48;
        const showDrag = paramsRef.current.drag ?? true;
        const rad = (deg * Math.PI) / 180;
        const ux = u * Math.cos(rad);
        const uy = u * Math.sin(rad);
        const tFlight = Math.max(0.6, (2 * uy) / g);
        const maxRangePhys = Math.max(10, ux * tFlight);
        const maxHeightPhys = Math.max(4, (uy * uy) / (2 * g));
        // Auto-fit nicely inside circular marble turntable (width ~5.8, height ~2.6)
        const scale = Math.min(5.7 / maxRangePhys, 2.55 / maxHeightPhys, 0.115);

        const key = `${u.toFixed(1)}_${deg.toFixed(1)}_${showDrag}`;
        if (key !== cachedKey) {
          cachedKey = key;
          disposeObject3D(curveGroup);
          curveGroup.clear();

          const pts: THREE.Vector3[] = [];
          const steps = 68;
          for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * tFlight;
            const px = launchX + ux * t * scale;
            const py = Math.max(0.16, (uy * t - 0.5 * g * t * t) * scale + 0.16);
            pts.push(new THREE.Vector3(px, py, 0));
          }

          // Primary Hermès Orange enamel trajectory arc
          const idealCurve = new THREE.CatmullRomCurve3(pts);
          const idealTube = new THREE.Mesh(
            new THREE.TubeGeometry(idealCurve, 72, 0.028, 12, false),
            orangeEnamelMat
          );
          idealTube.castShadow = true;
          curveGroup.add(idealTube);

          // Frosted architectural glass vertical curtain under the parabola
          const shape = new THREE.Shape();
          shape.moveTo(pts[0].x, 0.015);
          pts.forEach((p) => shape.lineTo(p.x, p.y));
          shape.lineTo(pts[pts.length - 1].x, 0.015);
          shape.closePath();
          const glassCurtain = new THREE.Mesh(
            new THREE.ShapeGeometry(shape),
            new THREE.MeshPhysicalMaterial({
              color: 0xe9dfd0,
              transparent: true,
              opacity: 0.18,
              roughness: 0.25,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          curveGroup.add(glassCurtain);

          // Equal-time champagne-gold strobe pearls (demonstrating constant vx & accelerating vy!)
          const pearlGeo = new THREE.SphereGeometry(0.055, 16, 16);
          const numPearls = 9;
          for (let p = 1; p < numPearls; p++) {
            const tp = (p / numPearls) * tFlight;
            const px = launchX + ux * tp * scale;
            const py = Math.max(0.16, (uy * tp - 0.5 * g * tp * tp) * scale + 0.16);
            const pearl = new THREE.Mesh(pearlGeo, champagneGoldMat);
            pearl.position.set(px, py, 0);
            pearl.castShadow = true;
            curveGroup.add(pearl);
          }

          // Apex fine vertical brass plumb-line & landing finial
          const tApex = uy / g;
          const apexX = launchX + ux * tApex * scale;
          const apexY = (uy * tApex - 0.5 * g * tApex * tApex) * scale + 0.16;
          const plumb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, apexY - 0.02, 8),
            champagneGoldMat
          );
          plumb.position.set(apexX, apexY / 2, 0);
          curveGroup.add(plumb);

          const landX = launchX + ux * tFlight * scale;
          const landFinial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.12, 0.06, 24),
            champagneGoldMat
          );
          landFinial.position.set(landX, 0.03, 0);
          curveGroup.add(landFinial);

          // Air drag comparison arc (offset gently in +Z for sculptural depth)
          if (showDrag) {
            const dragPts: THREE.Vector3[] = [];
            let dx = 0;
            let dy = 0;
            let dvx = ux;
            let dvy = uy;
            const k = 0.017;
            const stepDt = 0.025;
            for (let s = 0; s < 300; s++) {
              dragPts.push(
                new THREE.Vector3(
                  launchX + dx * scale,
                  Math.max(0.16, dy * scale + 0.16),
                  0.68
                )
              );
              const spd = Math.hypot(dvx, dvy);
              dvx += -k * spd * dvx * stepDt;
              dvy += (-g - k * spd * dvy) * stepDt;
              dx += dvx * stepDt;
              dy += dvy * stepDt;
              if (dy < 0 && s > 4) {
                dragPts.push(new THREE.Vector3(launchX + dx * scale, 0.16, 0.68));
                break;
              }
            }
            if (dragPts.length > 2) {
              const dCurve = new THREE.CatmullRomCurve3(dragPts);
              const dragMat = new THREE.MeshPhysicalMaterial({
                color: MAISON.oxbloodLacquer,
                roughness: 0.25,
                clearcoat: 0.8,
              });
              const dragTube = new THREE.Mesh(
                new THREE.TubeGeometry(dCurve, 56, 0.022, 10, false),
                dragMat
              );
              dragTube.castShadow = true;
              curveGroup.add(dragTube);
            }
          }
        }

        if (playingRef.current) {
          simT = (simT + dt * 0.92) % tFlight;
        }
        const tNow = Math.min(simT, tFlight);
        const bx = launchX + ux * tNow * scale;
        const by = Math.max(0.16, (uy * tNow - 0.5 * g * tNow * tNow) * scale + 0.16);
        ball.position.set(bx, by, 0);
        ballRing.rotation.y += dt * 1.4;
        groundReticle.position.set(bx, 0.015, 0);

        // Live machined 3D velocity needles
        disposeObject3D(dynGroup);
        dynGroup.clear();
        const vx = ux;
        const vy = uy - g * tNow;
        const vScale = 0.052;
        const origin = ball.position.clone();

        if (Math.abs(vx) > 0.2) {
          dynGroup.add(
            createPrecisionNeedle(
              new THREE.Vector3(vx, 0, 0),
              origin,
              Math.abs(vx) * vScale,
              MAISON.prussianLacquer,
              0.022
            )
          );
        }
        if (Math.abs(vy) > 0.3) {
          dynGroup.add(
            createPrecisionNeedle(
              new THREE.Vector3(0, vy, 0),
              origin,
              Math.abs(vy) * vScale,
              MAISON.warmBrass,
              0.022
            )
          );
        }
        const vMag = Math.hypot(vx, vy);
        if (vMag > 0.3) {
          dynGroup.add(
            createPrecisionNeedle(
              new THREE.Vector3(vx, vy, 0),
              origin,
              vMag * vScale,
              MAISON.orangeLacquer,
              0.026
            )
          );
        }
      };
    }

    // =========================================================================
    // SCENE II: 3D ARCHITECT'S BRASS INCLINOMETER & CALIBRATION WEIGHT
    // =========================================================================
    if (mode === 'inclined3d') {
      const rampPivot = new THREE.Group();
      rampPivot.position.set(2.35, 0.16, 0);
      exhibitGroup.add(rampPivot);

      // Machined obsidian base frame with brass pivot axle
      const baseFrame = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.12, 1.85),
        obsidianMat
      );
      baseFrame.position.set(-0.1, 0.06, 0);
      baseFrame.receiveShadow = true;
      baseFrame.castShadow = true;
      exhibitGroup.add(baseFrame);

      const hingeAxle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 2.05, 24),
        champagneGoldMat
      );
      hingeAxle.rotation.x = Math.PI / 2;
      hingeAxle.position.set(2.35, 0.16, 0);
      hingeAxle.castShadow = true;
      exhibitGroup.add(hingeAxle);

      // Brass inclinometer protractor arc at pivot
      const incArc = new THREE.Mesh(
        new THREE.RingGeometry(1.05, 1.13, 40, 1, Math.PI * 0.65, Math.PI * 0.35),
        champagneGoldMat
      );
      incArc.material.side = THREE.DoubleSide;
      incArc.position.set(2.35, 0.16, 0.96);
      exhibitGroup.add(incArc);

      // Carved alabaster/walnut ramp plank with brushed-gold guide tracks
      const rampLen = 4.9;
      const rampMesh = new THREE.Mesh(
        new THREE.BoxGeometry(rampLen, 0.13, 1.65),
        new THREE.MeshStandardMaterial({
          color: 0xf4eee2,
          roughness: 0.45,
          metalness: 0.08,
        })
      );
      rampMesh.position.set(-rampLen / 2, 0.065, 0);
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      rampPivot.add(rampMesh);

      const rail1 = new THREE.Mesh(
        new THREE.BoxGeometry(rampLen, 0.15, 0.055),
        champagneGoldMat
      );
      rail1.position.set(-rampLen / 2, 0.075, 0.84);
      const rail2 = rail1.clone();
      rail2.position.z = -0.84;
      rampPivot.add(rail1, rail2);

      // Sculpted Paris Calibration Weight Block (obsidian body + brass top bevel plate)
      const blockGroup = new THREE.Group();
      const blockBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.56, 0.86),
        obsidianMat
      );
      blockBody.castShadow = true;
      blockBody.receiveShadow = true;
      const brassPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.06, 0.76),
        champagneGoldMat
      );
      brassPlate.position.y = 0.31;
      brassPlate.castShadow = true;
      const brassKnob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.12, 0.12, 24),
        champagneGoldMat
      );
      brassKnob.position.y = 0.39;
      blockGroup.add(blockBody, brassPlate, brassKnob);
      rampPivot.add(blockGroup);

      const fbdGroup = new THREE.Group();
      exhibitGroup.add(fbdGroup);

      let slidePos = 0.25;

      updateScene = (dt: number) => {
        const thetaDeg = paramsRef.current.slopeAngle ?? 28;
        const mu = paramsRef.current.frictionMu ?? 0.22;
        const theta = (thetaDeg * Math.PI) / 180;

        rampPivot.rotation.z = -theta;

        const gSin = 9.81 * Math.sin(theta);
        const gCos = 9.81 * Math.cos(theta);
        const netAcc = Math.max(0, gSin - mu * gCos);

        if (playingRef.current) {
          if (netAcc > 0.05) {
            slidePos += dt * (0.16 + netAcc * 0.055);
            if (slidePos > 0.82) slidePos = 0.16;
          } else {
            slidePos = 0.45;
          }
        }

        const localX = -rampLen * (1 - slidePos);
        blockGroup.position.set(localX, 0.13 + 0.28, 0);

        rampPivot.updateMatrixWorld(true);
        const worldCoM = new THREE.Vector3();
        blockBody.getWorldPosition(worldCoM);

        disposeObject3D(fbdGroup);
        fbdGroup.clear();

        const fScale = 0.175;
        fbdGroup.add(
          createPrecisionNeedle(
            new THREE.Vector3(0, -1, 0),
            worldCoM,
            9.81 * fScale,
            MAISON.oxbloodLacquer,
            0.026
          )
        );
        const normalDir = new THREE.Vector3(Math.sin(theta), Math.cos(theta), 0);
        fbdGroup.add(
          createPrecisionNeedle(
            normalDir,
            worldCoM,
            gCos * fScale,
            MAISON.prussianLacquer,
            0.026
          )
        );
        const downSlopeDir = new THREE.Vector3(Math.cos(theta), -Math.sin(theta), 0);
        fbdGroup.add(
          createPrecisionNeedle(
            downSlopeDir,
            worldCoM,
            gSin * fScale,
            MAISON.orangeLacquer,
            0.026
          )
        );
        const fMag = Math.min(gSin, mu * gCos);
        if (fMag > 0.15) {
          fbdGroup.add(
            createPrecisionNeedle(
              downSlopeDir.clone().negate(),
              worldCoM,
              fMag * fScale,
              MAISON.forestLacquer,
              0.024
            )
          );
        }
      };
    }

    // =========================================================================
    // SCENE III: 3D CHAMPAGNE-GOLD CRYSTAL LATTICE TENSILE RIG
    // =========================================================================
    if (mode === 'lattice3d') {
      const nx = 3;
      const ny = 4;
      const nz = 3;
      const atoms: THREE.Mesh[] = [];
      const bonds: { mesh: THREE.Mesh; a: number; b: number; isVertical: boolean }[] = [];

      const atomGeo = new THREE.SphereGeometry(0.16, 28, 28);
      const idxOf = (ix: number, iy: number, iz: number) => ix * ny * nz + iy * nz + iz;

      for (let ix = 0; ix < nx; ix++) {
        for (let iy = 0; iy < ny; iy++) {
          for (let iz = 0; iz < nz; iz++) {
            const m = new THREE.Mesh(atomGeo, champagneGoldMat);
            m.castShadow = true;
            exhibitGroup.add(m);
            atoms.push(m);
          }
        }
      }

      const bondGeo = new THREE.CylinderGeometry(0.026, 0.026, 1, 12);
      const bondMat = new THREE.MeshPhysicalMaterial({
        color: MAISON.forestLacquer,
        roughness: 0.22,
        metalness: 0.25,
        clearcoat: 0.9,
      });

      for (let ix = 0; ix < nx; ix++) {
        for (let iy = 0; iy < ny; iy++) {
          for (let iz = 0; iz < nz; iz++) {
            const cur = idxOf(ix, iy, iz);
            const neighbors: [number, number, number, boolean][] = [
              [ix + 1, iy, iz, false],
              [ix, iy + 1, iz, true],
              [ix, iy, iz + 1, false],
            ];
            for (const [jx, jy, jz, isV] of neighbors) {
              if (jx < nx && jy < ny && jz < nz) {
                const mesh = new THREE.Mesh(bondGeo, bondMat);
                mesh.castShadow = true;
                exhibitGroup.add(mesh);
                bonds.push({ mesh, a: cur, b: idxOf(jx, jy, jz), isVertical: isV });
              }
            }
          }
        }
      }

      // Precision obsidian & brass hydraulic tensile jaws + twin steel guide rods
      const bottomJaw = new THREE.Group();
      const bPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.16, 48), obsidianMat);
      bPlate.position.y = 0.08;
      bPlate.receiveShadow = true;
      const bRim = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.022, 12, 64), champagneGoldMat);
      bRim.rotation.x = Math.PI / 2;
      bRim.position.y = 0.16;
      bottomJaw.add(bPlate, bRim);

      const topJaw = new THREE.Group();
      const tPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 48), obsidianMat);
      tPlate.castShadow = true;
      const tRim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.022, 12, 64), champagneGoldMat);
      tRim.rotation.x = Math.PI / 2;
      topJaw.add(tPlate, tRim);

      // Twin slender vertical guide columns
      const guideMat = new THREE.MeshStandardMaterial({
        color: 0xb0a798,
        roughness: 0.2,
        metalness: 0.85,
      });
      const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 16), guideMat);
      colL.position.set(-1.35, 1.8, 0);
      const colR = colL.clone();
      colR.position.x = 1.35;

      exhibitGroup.add(bottomJaw, topJaw, colL, colR);

      const loadArrows = new THREE.Group();
      exhibitGroup.add(loadArrows);
      const upVec = new THREE.Vector3(0, 1, 0);

      updateScene = (_dt: number, elapsed: number) => {
        const baseStrain = (paramsRef.current.strainPct ?? 16) / 100;
        const osc = playingRef.current ? Math.sin(elapsed * 1.5) * 0.035 : 0;
        const eps = Math.max(0, Math.min(0.42, baseStrain + osc));
        const lateralScale = Math.max(0.72, 1 - 0.34 * eps);
        const spacingX = 0.82 * lateralScale;
        const spacingY = 0.68 * (1 + eps);

        if (eps < 0.16) {
          bondMat.color.setHex(MAISON.forestLacquer);
        } else if (eps < 0.28) {
          bondMat.color.setHex(MAISON.orangeLacquer);
        } else {
          bondMat.color.setHex(MAISON.oxbloodLacquer);
        }

        const baseOffsetY = 0.34;
        for (let ix = 0; ix < nx; ix++) {
          for (let iy = 0; iy < ny; iy++) {
            for (let iz = 0; iz < nz; iz++) {
              const i = idxOf(ix, iy, iz);
              atoms[i].position.set(
                (ix - (nx - 1) / 2) * spacingX,
                baseOffsetY + iy * spacingY,
                (iz - (nz - 1) / 2) * spacingX
              );
            }
          }
        }

        for (const b of bonds) {
          const pA = atoms[b.a].position;
          const pB = atoms[b.b].position;
          const diff = new THREE.Vector3().subVectors(pB, pA);
          const len = diff.length();
          b.mesh.position.copy(pA).addScaledVector(diff, 0.5);
          b.mesh.scale.set(b.isVertical ? 1.05 : 0.82, len, b.isVertical ? 1.05 : 0.82);
          b.mesh.quaternion.setFromUnitVectors(upVec, diff.normalize());
        }

        const topY = baseOffsetY + (ny - 1) * spacingY + 0.22;
        topJaw.position.y = topY;

        disposeObject3D(loadArrows);
        loadArrows.clear();
        loadArrows.add(
          createPrecisionNeedle(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(0, topY + 0.08, 0),
            0.55 + eps * 1.9,
            MAISON.orangeLacquer,
            0.032
          )
        );
      };
    }

    // =========================================================================
    // SCENE IV: 3D ASTROLABE OPTICAL POLARISER & TRANSVERSE EM WAVE
    // =========================================================================
    if (mode === 'polarisation3d') {
      const centerY = 1.65;

      // Fine brushed-brass optical propagation rail
      const propAxis = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 6.8, 12),
        champagneGoldMat
      );
      propAxis.rotation.z = Math.PI / 2;
      propAxis.position.set(0, centerY, 0);
      exhibitGroup.add(propAxis);

      // Ornate rotating brass astrolabe polariser assembly at x = 0.2
      const polariserMount = new THREE.Group();
      polariserMount.position.set(0.2, centerY, 0);
      exhibitGroup.add(polariserMount);

      // Outer static brass cradle ring
      const outerCradle = new THREE.Mesh(
        new THREE.TorusGeometry(1.42, 0.045, 20, 72),
        obsidianMat
      );
      outerCradle.rotation.y = Math.PI / 2;
      outerCradle.castShadow = true;
      polariserMount.add(outerCradle);

      // Pedestal stem connecting cradle to marble disc
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.14, centerY - 1.4, 24),
        obsidianMat
      );
      stem.position.set(0.2, (centerY - 1.4) / 2, 0);
      exhibitGroup.add(stem);

      // Inner rotating gold bezel + translucent crystal lens + fine polarising grid
      const rotator = new THREE.Group();
      polariserMount.add(rotator);

      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.28, 0.052, 20, 72),
        champagneGoldMat
      );
      innerRing.rotation.y = Math.PI / 2;
      innerRing.castShadow = true;
      rotator.add(innerRing);

      // Translucent optical quartz glass lens inside polariser
      const crystalLens = new THREE.Mesh(
        new THREE.CylinderGeometry(1.24, 1.24, 0.03, 56),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transmission: 0.72,
          transparent: true,
          opacity: 0.35,
          roughness: 0.08,
          ior: 1.48,
        })
      );
      crystalLens.rotation.z = Math.PI / 2;
      rotator.add(crystalLens);

      // Ultra-fine parallel obsidian polarising slats
      for (let s = -4; s <= 4; s++) {
        const zOff = s * 0.24;
        const h = Math.sqrt(Math.max(0.05, 1.2 * 1.2 - zOff * zOff)) * 2;
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, h, 0.016),
          obsidianMat
        );
        slat.position.set(0, 0, zOff);
        rotator.add(slat);
      }

      // Harmonic field rods with polished pearl tips
      const countBefore = 24;
      const countAfter = 22;
      const stickGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 10);
      const pearlGeo = new THREE.SphereGeometry(0.044, 16, 16);

      const bLacquerMat = new THREE.MeshPhysicalMaterial({
        color: MAISON.prussianLacquer,
        roughness: 0.18,
        clearcoat: 1.0,
      });
      const tLacquerMat = new THREE.MeshPhysicalMaterial({
        color: MAISON.forestLacquer,
        roughness: 0.18,
        clearcoat: 1.0,
      });

      const eBefore: { rod: THREE.Mesh; tip: THREE.Mesh }[] = [];
      const bBefore: { rod: THREE.Mesh; tip: THREE.Mesh }[] = [];
      const eAfter: { rod: THREE.Mesh; tip: THREE.Mesh }[] = [];

      for (let i = 0; i < countBefore; i++) {
        const er = new THREE.Mesh(stickGeo, orangeEnamelMat);
        const et = new THREE.Mesh(pearlGeo, orangeEnamelMat);
        er.castShadow = true;
        exhibitGroup.add(er, et);
        eBefore.push({ rod: er, tip: et });

        const br = new THREE.Mesh(stickGeo, bLacquerMat);
        const bt = new THREE.Mesh(pearlGeo, bLacquerMat);
        exhibitGroup.add(br, bt);
        bBefore.push({ rod: br, tip: bt });
      }

      for (let i = 0; i < countAfter; i++) {
        const tr = new THREE.Mesh(stickGeo, tLacquerMat);
        const tt = new THREE.Mesh(pearlGeo, champagneGoldMat);
        tr.castShadow = true;
        exhibitGroup.add(tr, tt);
        eAfter.push({ rod: tr, tip: tt });
      }

      let phase = 0;
      const upY = new THREE.Vector3(0, 1, 0);

      updateScene = (dt: number) => {
        const polDeg = paramsRef.current.polariserAngle ?? 35;
        const freq = paramsRef.current.waveFreq ?? 1.1;
        const polRad = (polDeg * Math.PI) / 180;
        const cosP = Math.cos(polRad);

        rotator.rotation.x = polRad;

        if (playingRef.current) {
          phase += dt * 3.0 * freq;
        }

        const amp = 1.02;
        const k = 1.85;

        for (let i = 0; i < countBefore; i++) {
          const x = -3.35 + (i / (countBefore - 1)) * 3.35;
          const val = Math.sin(k * x - phase) * amp;
          const absV = Math.max(0.015, Math.abs(val));

          eBefore[i].rod.scale.set(1, absV, 1);
          eBefore[i].rod.position.set(x, centerY + val / 2, 0);
          eBefore[i].tip.position.set(x, centerY + val, 0);

          const bVal = val * 0.78;
          bBefore[i].rod.scale.set(1, Math.max(0.015, Math.abs(bVal)), 1);
          bBefore[i].rod.position.set(x, centerY, bVal / 2);
          bBefore[i].rod.rotation.set(Math.PI / 2, 0, 0);
          bBefore[i].tip.position.set(x, centerY, bVal);
        }

        const transDir = new THREE.Vector3(0, Math.cos(polRad), Math.sin(polRad)).normalize();
        const transQuat = new THREE.Quaternion().setFromUnitVectors(upY, transDir);

        for (let i = 0; i < countAfter; i++) {
          const x = 0.45 + (i / (countAfter - 1)) * 2.95;
          const val = Math.sin(k * x - phase) * amp * cosP;
          const visible = Math.abs(cosP) > 0.03;
          eAfter[i].rod.visible = visible;
          eAfter[i].tip.visible = visible;
          eAfter[i].rod.scale.set(1, Math.max(0.012, Math.abs(val)), 1);
          eAfter[i].rod.position.set(
            x,
            centerY + (val * transDir.y) / 2,
            (val * transDir.z) / 2
          );
          eAfter[i].rod.quaternion.copy(transQuat);
          eAfter[i].tip.position.set(
            x,
            centerY + val * transDir.y,
            val * transDir.z
          );
        }
      };
    }

    // Main render loop
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Gentle luxury orbital drift for gallery gold dust
      goldDust.rotation.y = elapsed * 0.04;
      goldDust.position.y = Math.sin(elapsed * 0.5) * 0.08;

      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 0.65;
      controls.update();

      updateScene(dt, elapsed);
      renderer.render(scene, camera);
    };
    animId = window.requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      window.cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      envTarget.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [mode]);

  if (webglError) {
    return (
      <div className={`flex items-center justify-center border border-[#E5DEC9] bg-[#F6F2EA] p-6 text-xs text-[#6B6359] ${heightClass}`}>
        此瀏覽器暫不支援 WebGL 3D 渲染，請啟用硬體加速後重新整理頁面。
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden border border-[#E5DEC9] bg-[#F6F2EA] ${heightClass}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 left-3 bg-[#FAF8F4]/90 border border-[#E5DEC9] px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em] text-[#6B6359]">
        Drag 360° · Scroll to Zoom
      </div>
    </div>
  );
};
