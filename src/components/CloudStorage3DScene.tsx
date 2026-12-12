import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BucketItem, FileItem, FolderItem } from '../seedData';

interface CloudStorage3DSceneProps {
  buckets: BucketItem[];
  folders: FolderItem[];
  files: FileItem[];
  activeBucket: string;
  onSelectBucket: (bucketName: string) => void;
  onOpenBucket?: (bucketName: string) => void;
}

interface BucketSummaryNode {
  name: string;
  description: string;
  folderCount: number;
  fileCount: number;
  totalBytes: number;
  formats: Array<FileItem['fileType']>;
}

// Terracotta, Sage, Warm Gold, Burnt Sienna, Clay accents
const BUCKET_ACCENTS = [0xe07a5f, 0x3d8b68, 0xeab308, 0xc85a3f, 0xd97706];
const FILE_TYPE_COLORS: Record<FileItem['fileType'], number> = {
  PDF: 0xe07a5f,
  DOCX: 0xd97706,
  XLSX: 0x3d8b68,
  JPG: 0xc2410c,
};

const _tmpVec = new THREE.Vector3();

function createFloorGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const radial = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.5);
    radial.addColorStop(0, 'rgba(224, 122, 95, 0.28)');
    radial.addColorStop(0.45, 'rgba(217, 119, 6, 0.14)');
    radial.addColorStop(1, 'rgba(43, 25, 20, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(244, 162, 134, 0.24)';
    ctx.lineWidth = 1.5;
    for (const r of [70, 130, 190, 242]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(252, 232, 178, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40);
      ctx.lineTo(cx + Math.cos(ang) * 244, cy + Math.sin(ang) * 244);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-1.05, -0.35);
  s.lineTo(1.05, -0.35);
  s.absarc(1.05, 0.03, 0.38, -Math.PI / 2, Math.PI / 2.2, false);
  s.absarc(0.55, 0.42, 0.48, 0.15, Math.PI * 0.92, false);
  s.absarc(-0.22, 0.48, 0.56, 0.1, Math.PI * 0.95, false);
  s.absarc(-0.95, 0.05, 0.4, Math.PI * 0.6, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

export const CloudStorage3DScene: React.FC<CloudStorage3DSceneProps> = ({
  buckets,
  folders,
  files,
  activeBucket,
  onSelectBucket,
  onOpenBucket,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const nodeSummaries: BucketSummaryNode[] = buckets.map((b) => {
    const bFiles = files.filter((f) => f.bucketName === b.name);
    const bFolders = folders.filter((fo) => fo.bucketName === b.name);
    return {
      name: b.name,
      description: b.description,
      folderCount: bFolders.length,
      fileCount: bFiles.length,
      totalBytes: bFiles.reduce((acc, item) => acc + Number(item.fileSize || 0), 0),
      formats: bFiles.map((f) => f.fileType),
    };
  });

  const summariesRef = useRef<BucketSummaryNode[]>(nodeSummaries);
  summariesRef.current = nodeSummaries;
  const activeBucketRef = useRef(activeBucket);
  activeBucketRef.current = activeBucket;
  const onSelectRef = useRef(onSelectBucket);
  onSelectRef.current = onSelectBucket;
  const onOpenRef = useRef(onOpenBucket);
  onOpenRef.current = onOpenBucket;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 360;

    // Warm Espresso-Terracotta Studio Background + Matching Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2b1914);
    scene.fog = new THREE.FogExp2(0x2b1914, 0.026);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 6.2, 11.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x3b1f18, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(7, 11, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe07a5f, 1.5);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.target.set(0, 1.0, 0);

    // Ground platform & procedural terracotta radial grid
    const floorTex = createFloorGridTexture();
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
    });
    const floorDisc = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = 0.01;
    scene.add(floorDisc);

    const studioBase = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 0.16, 64),
      new THREE.MeshStandardMaterial({
        color: 0x3b231c,
        roughness: 0.72,
        metalness: 0.25,
      })
    );
    studioBase.position.y = -0.08;
    studioBase.receiveShadow = true;
    scene.add(studioBase);

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      floorTex,
      floorMat,
      floorDisc.geometry,
      studioBase.geometry,
      studioBase.material as THREE.Material,
    ];

    // =========================================================================
    // CENTRAL CLOUD CORE HUB (Composite 7-part THREE.Group)
    // =========================================================================
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const corePedestalMat = new THREE.MeshStandardMaterial({
      color: 0x5c3429,
      roughness: 0.28,
      metalness: 0.82,
    });
    const corePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 0.36, 32), corePedestalMat);
    corePedestal.position.y = 0.18;
    corePedestal.castShadow = true;
    corePedestal.receiveShadow = true;
    coreGroup.add(corePedestal);

    const coreTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe07a5f,
      emissive: 0xc85a3f,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.65,
    });
    const coreTrimRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 16, 48), coreTrimMat);
    coreTrimRing.rotation.x = Math.PI / 2;
    coreTrimRing.position.y = 0.37;
    coreGroup.add(coreTrimRing);

    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xfbe1d4,
      emissive: 0xe07a5f,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72,
    });
    const coreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 1.65, 24), beamMat);
    coreBeam.position.y = 1.18;
    coreGroup.add(coreBeam);

    const cloudAssembly = new THREE.Group();
    cloudAssembly.position.y = 2.15;
    coreGroup.add(cloudAssembly);

    const cloudGeo = new THREE.ExtrudeGeometry(createCloudShape(), {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.14,
      bevelSegments: 4,
    });
    cloudGeo.center();
    const cloudMat = new THREE.MeshPhysicalMaterial({
      color: 0xfdf8f2,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      emissive: 0xe07a5f,
      emissiveIntensity: 0.14,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.castShadow = true;
    cloudAssembly.add(cloudMesh);

    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.85,
    });
    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.032, 12, 64), haloMat);
    outerHalo.rotation.x = Math.PI / 2.4;
    cloudAssembly.add(outerHalo);

    const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.024, 12, 64), coreTrimMat);
    innerHalo.rotation.x = -Math.PI / 2.6;
    cloudAssembly.add(innerHalo);

    disposables.push(
      corePedestalMat,
      corePedestal.geometry,
      coreTrimMat,
      coreTrimRing.geometry,
      beamMat,
      coreBeam.geometry,
      cloudGeo,
      cloudMat,
      haloMat,
      outerHalo.geometry,
      innerHalo.geometry
    );

    // =========================================================================
    // BUCKET CLUSTER NODES & ANIMATED DATA PACKETS
    // =========================================================================
    const clusterGroup = new THREE.Group();
    scene.add(clusterGroup);

    interface BucketVisual {
      name: string;
      root: THREE.Group;
      hitBox: THREE.Mesh;
      shell: THREE.Mesh;
      fillCore: THREE.Mesh;
      capGroup: THREE.Group;
      beaconMat: THREE.MeshStandardMaterial;
      orbitRing: THREE.Group;
      packetMesh: THREE.Mesh;
      curve: THREE.QuadraticBezierCurve3;
      phaseOffset: number;
      targetFillScale: number;
    }

    const bucketVisuals: BucketVisual[] = [];
    const hitMeshes: THREE.Object3D[] = [];

    const docPlateGeo = new THREE.BoxGeometry(0.24, 0.32, 0.04);
    const packetGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const tubeMatShared = new THREE.MeshStandardMaterial({
      color: 0xf4a286,
      emissive: 0xe07a5f,
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.5,
      transparent: true,
      opacity: 0.65,
    });
    disposables.push(docPlateGeo, packetGeo, tubeMatShared);

    function rebuildCluster(items: BucketSummaryNode[]) {
      while (clusterGroup.children.length > 0) {
        clusterGroup.remove(clusterGroup.children[0]);
      }
      bucketVisuals.length = 0;
      hitMeshes.length = 0;

      const count = Math.max(1, items.length);
      const radius = 4.35;

      items.forEach((item, idx) => {
        const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const accentHex = BUCKET_ACCENTS[idx % BUCKET_ACCENTS.length];

        const root = new THREE.Group();
        root.position.set(x, 0, z);
        clusterGroup.add(root);

        // 1. Octagonal bronze/espresso pedestal
        const pedMat = new THREE.MeshStandardMaterial({
          color: 0x4e2d24,
          roughness: 0.3,
          metalness: 0.85,
        });
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.98, 0.28, 8), pedMat);
        ped.position.y = 0.14;
        ped.castShadow = true;
        ped.receiveShadow = true;
        root.add(ped);

        // 2. Luminous accent collar ring
        const beaconMat = new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.6,
          roughness: 0.22,
          metalness: 0.7,
        });
        const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.04, 12, 32), beaconMat);
        baseRing.rotation.x = Math.PI / 2;
        baseRing.position.y = 0.29;
        root.add(baseRing);

        // 3. Dynamic capacity fill core
        const fillRatio = Math.min(1, 0.22 + item.fileCount * 0.14);
        const fillMat = new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.42,
          roughness: 0.25,
          metalness: 0.35,
        });
        const fillGeo = new THREE.CylinderGeometry(0.56, 0.56, 1.3, 24);
        fillGeo.translate(0, 0.65, 0);
        const fillCore = new THREE.Mesh(fillGeo, fillMat);
        fillCore.position.y = 0.32;
        fillCore.scale.y = fillRatio;
        root.add(fillCore);

        // 4. Translucent glass/cream cylinder shell
        const shellMat = new THREE.MeshPhysicalMaterial({
          color: 0xfdf8f2,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          transmission: isSoftwareGl ? 0 : 0.48,
          transparent: true,
          opacity: isSoftwareGl ? 0.38 : 0.82,
          depthWrite: false,
        });
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.48, 28, 1, false), shellMat);
        shell.position.y = 1.06;
        shell.renderOrder = 2;
        root.add(shell);

        // 5. Beveled top lid assembly
        const capGroup = new THREE.Group();
        capGroup.position.y = 1.84;
        root.add(capGroup);

        const capMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.14, 28), pedMat);
        capMesh.castShadow = true;
        capGroup.add(capMesh);

        const topBeacon = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 12, 32), beaconMat);
        topBeacon.rotation.x = Math.PI / 2;
        topBeacon.position.y = 0.09;
        capGroup.add(topBeacon);

        // 6. Orbiting 3D document plates
        const orbitRing = new THREE.Group();
        orbitRing.position.y = 1.2;
        root.add(orbitRing);

        const docColors = item.formats.length > 0 ? item.formats : (['PDF', 'DOCX', 'XLSX'] as const);
        const plateCount = Math.min(8, Math.max(2, item.fileCount));
        for (let p = 0; p < plateCount; p++) {
          const fmt = docColors[p % docColors.length];
          const plateColor = FILE_TYPE_COLORS[fmt] || 0xe07a5f;
          const plateMat = new THREE.MeshStandardMaterial({
            color: plateColor,
            emissive: plateColor,
            emissiveIntensity: 0.28,
            roughness: 0.3,
            metalness: 0.25,
          });
          const plate = new THREE.Mesh(docPlateGeo, plateMat);
          const pAng = (p / plateCount) * Math.PI * 2;
          plate.position.set(Math.cos(pAng) * 1.12, Math.sin(p * 1.4) * 0.22, Math.sin(pAng) * 1.12);
          plate.rotation.y = -pAng + Math.PI / 2;
          orbitRing.add(plate);
          disposables.push(plateMat);
        }

        const hitBox = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 2.2, 12),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitBox.position.y = 1.1;
        hitBox.userData.bucketName = item.name;
        hitBox.layers.set(1);
        root.add(hitBox);
        hitMeshes.push(hitBox);

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 1.55, 0),
          new THREE.Vector3(x * 0.5, 2.5, z * 0.5),
          new THREE.Vector3(x, 0.35, z)
        );
        const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.032, 8, false);
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMatShared);
        clusterGroup.add(tubeMesh);

        const packetMat = new THREE.MeshStandardMaterial({
          color: 0xfdf8f2,
          emissive: accentHex,
          emissiveIntensity: 1.4,
          roughness: 0.1,
          metalness: 0.2,
        });
        const packetMesh = new THREE.Mesh(packetGeo, packetMat);
        clusterGroup.add(packetMesh);

        disposables.push(
          pedMat,
          ped.geometry,
          beaconMat,
          baseRing.geometry,
          fillMat,
          fillGeo,
          shellMat,
          shell.geometry,
          capMesh.geometry,
          topBeacon.geometry,
          hitBox.geometry,
          hitBox.material as THREE.Material,
          tubeGeo,
          packetMat
        );

        bucketVisuals.push({
          name: item.name,
          root,
          hitBox,
          shell,
          fillCore,
          capGroup,
          beaconMat,
          orbitRing,
          packetMesh,
          curve,
          phaseOffset: idx * 0.23,
          targetFillScale: fillRatio,
        });
      });
    }

    rebuildCluster(summariesRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveTs = 0;
    let currentHover: string | null = null;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTs < 45) return;
      lastMoveTs = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const hitName = hits.length > 0 ? String(hits[0].object.userData.bucketName || '') : null;
      if (hitName !== currentHover) {
        currentHover = hitName;
        renderer.domElement.style.cursor = hitName ? 'pointer' : 'default';
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const name = String(hits[0].object.userData.bucketName || '');
        if (name) {
          onSelectRef.current(name);
          if (onOpenRef.current) {
            onOpenRef.current(name);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastBucketSignature = summariesRef.current.map((s) => `${s.name}:${s.fileCount}`).join('|');

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const sig = summariesRef.current.map((s) => `${s.name}:${s.fileCount}`).join('|');
      if (sig !== lastBucketSignature) {
        lastBucketSignature = sig;
        rebuildCluster(summariesRef.current);
      }

      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const activeName = activeBucketRef.current;

      cloudAssembly.position.y = 2.15 + Math.sin(elapsed * 1.7) * 0.13;
      cloudMesh.rotation.y = elapsed * 0.45;
      outerHalo.rotation.z = elapsed * 0.6;
      innerHalo.rotation.z = -elapsed * 0.8;

      clusterGroup.rotation.y += delta * 0.16;

      for (let i = 0; i < bucketVisuals.length; i++) {
        const bv = bucketVisuals[i];
        const isActive = bv.name === activeName;

        const targetY = isActive ? 0.28 + Math.sin(elapsed * 2.2) * 0.08 : Math.sin(elapsed * 1.4 + i) * 0.05;
        bv.root.position.y = THREE.MathUtils.damp(bv.root.position.y, targetY, 6, delta);

        bv.capGroup.position.y = THREE.MathUtils.damp(bv.capGroup.position.y, 1.84, 6, delta);
        bv.shell.position.y = THREE.MathUtils.damp(bv.shell.position.y, 1.06, 6, delta);
        bv.fillCore.scale.y = THREE.MathUtils.damp(bv.fillCore.scale.y, bv.targetFillScale, 5, delta);
        bv.beaconMat.emissiveIntensity = THREE.MathUtils.damp(
          bv.beaconMat.emissiveIntensity,
          isActive ? 1.45 : 0.48,
          6,
          delta
        );

        bv.orbitRing.rotation.y += delta * (isActive ? 1.15 : 0.45);
        bv.orbitRing.position.y = THREE.MathUtils.damp(bv.orbitRing.position.y, 1.15, 6, delta);

        const t = (elapsed * (isActive ? 0.55 : 0.32) + bv.phaseOffset) % 1;
        bv.curve.getPoint(t, _tmpVec);
        bv.packetMesh.position.copy(_tmpVec);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      aria-label="Visualisasi 3D Cluster Cloud Storage"
      className="relative w-full h-[320px] sm:h-[360px] rounded-3xl overflow-hidden bg-[#2B1914] border border-[#DFB9A8]/50 shadow-[0_14px_38px_rgba(61,52,47,0.18)]"
    >
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 bg-[#2B1914] flex items-center justify-center text-[#FDF8F2] text-sm font-bold">
          Konteks WebGL 3D sedang dipulihkan...
        </div>
      )}
    </section>
  );
};
