import * as THREE from 'three';
import {
  DOORS,
  LookTuning,
  REVISION_R3_ITEMS,
  ROOMS_DATA,
  RoofZoneType,
  WINDOWS,
} from '../data/floorPlan';
import {
  createClayTileTextures,
  createCompassRoseTexture,
  createContactAoTexture,
  createFlatConcreteTextures,
  createFloorLabelTexture,
  createGraniteTextures,
  createGravelGroundTextures,
  createInteriorFloorTexture,
  createPlasterTextures,
  createPlinthTextures,
  createRevisionDiscTexture,
  createSheetRoofTextures,
  createTimberTextures,
  createZoneOverlayTexture,
} from './textures';

export interface HouseSceneHandle {
  raycastTargets: THREE.Object3D[];
  roofMaterials: THREE.MeshStandardMaterial[];
  roofObjects: THREE.Object3D[];
  planOverlayObjects: THREE.Object3D[];
  zonePlateMaterials: THREE.MeshStandardMaterial[];
  roomFloorMats: Map<string, THREE.MeshStandardMaterial>;
  roomOutlineLines: Map<string, THREE.LineLoop>;
  // Tunable materials & solar sky
  wallMat: THREE.MeshStandardMaterial;
  clayTileMat: THREE.MeshStandardMaterial;
  timberMat: THREE.MeshStandardMaterial;
  windowGlassMat: THREE.MeshPhysicalMaterial;
  tubeLightMat: THREE.MeshStandardMaterial;
  skyDomeMat: THREE.ShaderMaterial;
  interiorGlowLights: THREE.PointLight[];
  // Cleanup
  dispose: () => void;
}

const PLINTH_H = 0.56;
const WALL_H = 2.9;
const WALL_TOP = PLINTH_H + WALL_H; // 3.46
const WALL_T = 0.24;
const THIN_T = 0.14;

/**
 * Helper to create a clean sloped quad / triangle BufferGeometry with world-scale UVs
 */
function buildRoofSlopeMesh(
  triangles: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3]>,
  material: THREE.Material,
  uvScale: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];

  for (const [a, b, c] of triangles) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    // Project UVs smoothly in XZ/slope space so Mangalore tile courses run down toward eaves
    uvs.push(
      a.x * uvScale,
      (a.z + a.y * 0.85) * uvScale,
      b.x * uvScale,
      (b.z + b.y * 0.85) * uvScale,
      c.x * uvScale,
      (c.z + c.y * 0.85) * uvScale,
    );
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildKeralaHouseScene(
  scene: THREE.Scene,
  maxAniso: number,
  initialTuning: LookTuning,
): HouseSceneHandle {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // --------------------------------------------------------------------------
  // 1. PROCEDURAL PBR TEXTURES & MATERIALS
  // --------------------------------------------------------------------------
  const clayTex = createClayTileTextures(maxAniso);
  const plasterTex = createPlasterTextures(maxAniso);
  const plinthTex = createPlinthTextures(maxAniso);
  const graniteTex = createGraniteTextures(maxAniso);
  const timberTex = createTimberTextures(maxAniso);
  const sheetTex = createSheetRoofTextures(maxAniso);
  const flatConcreteTex = createFlatConcreteTextures(maxAniso);
  const gravelTex = createGravelGroundTextures(maxAniso);
  const interiorFloorTex = trackTex(createInteriorFloorTexture(maxAniso));

  [clayTex, plasterTex, plinthTex, graniteTex, timberTex, sheetTex, flatConcreteTex, gravelTex].forEach(
    (set) => {
      trackTex(set.map);
      trackTex(set.bumpMap);
      trackTex(set.roughnessMap);
    },
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: plasterTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      color: new THREE.Color('#f7f4ee'),
    }),
  );

  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plinthTex.map,
      bumpMap: plinthTex.bumpMap,
      bumpScale: 0.02,
      roughnessMap: plinthTex.roughnessMap,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );

  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: graniteTex.map,
      bumpMap: graniteTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: graniteTex.roughnessMap,
      roughness: 0.36,
      metalness: 0.12,
    }),
  );

  const timberMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: timberTex.map,
      bumpMap: timberTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: timberTex.roughnessMap,
      roughness: 0.52,
      metalness: 0.04,
      color: new THREE.Color('#ffffff'),
    }),
  );

  const clayTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: clayTex.map,
      bumpMap: clayTex.bumpMap,
      bumpScale: 0.09,
      roughnessMap: clayTex.roughnessMap,
      roughness: 0.86,
      metalness: 0.03,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
      color: new THREE.Color('#d9c9bf'),
    }),
  );

  const ridgeCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a3228',
      roughness: 0.82,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    }),
  );

  const soffitTimberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#231b17',
      roughness: 0.78,
      metalness: 0.05,
      transparent: true,
      opacity: 1,
    }),
  );

  const sheetRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sheetTex.map,
      bumpMap: sheetTex.bumpMap,
      bumpScale: 0.06,
      roughnessMap: sheetTex.roughnessMap,
      roughness: 0.65,
      metalness: 0.25,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
    }),
  );

  const flatConcreteRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: flatConcreteTex.map,
      bumpMap: flatConcreteTex.bumpMap,
      bumpScale: 0.03,
      roughnessMap: flatConcreteTex.roughnessMap,
      roughness: 0.9,
      metalness: 0.03,
      transparent: true,
      opacity: 1,
    }),
  );

  const gableOrnamentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eef1ef',
      roughness: 0.68,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    }),
  );

  const ironGrillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1d20',
      roughness: 0.45,
      metalness: 0.6,
    }),
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#1b2d33',
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      ior: 1.5,
      transparent: true,
      opacity: 0.36,
      emissive: new THREE.Color('#ffbe6b'),
      emissiveIntensity: 0,
    }),
  );

  // Atmospheric gradient Sky Dome with sun halo & solar disc
  const skyDomeMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color('#70a8cc') },
        uHorizonColor: { value: new THREE.Color('#dce6e5') },
        uGroundBounceColor: { value: new THREE.Color('#8e8474') },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.7, -0.35).normalize() },
        uSunColor: { value: new THREE.Color('#fff5dc') },
        uSunDiscIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundBounceColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunDiscIntensity;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 sky = h >= 0.0
            ? mix(uHorizonColor, uZenithColor, pow(clamp(h, 0.0, 1.0), 0.58))
            : mix(uHorizonColor, uGroundBounceColor, clamp(-h * 3.5, 0.0, 1.0));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.35 * uSunDiscIntensity;
          float core = smoothstep(0.9985, 0.9996, sunDot) * 2.2 * uSunDiscIntensity;
          vec3 col = sky + uSunColor * (halo + core);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(95, 32, 20)), skyDomeMat);
  scene.add(skyDome);

  const roofObjects: THREE.Object3D[] = [];
  const roofMaterials: THREE.MeshStandardMaterial[] = [
    clayTileMat,
    ridgeCapMat,
    soffitTimberMat,
    sheetRoofMat,
    flatConcreteRoofMat,
    gableOrnamentMat,
  ];
  const planOverlayObjects: THREE.Object3D[] = [];
  const raycastTargets: THREE.Object3D[] = [];
  const zonePlateMaterials: THREE.MeshStandardMaterial[] = [];
  const roomFloorMats = new Map<string, THREE.MeshStandardMaterial>();
  const roomOutlineLines = new Map<string, THREE.LineLoop>();
  const interiorGlowLights: THREE.PointLight[] = [];

  // --------------------------------------------------------------------------
  // 2. COURTYARD GROUND, LATERITE APRON, GATE POST, POTS & TROPICAL TREES
  // --------------------------------------------------------------------------
  const groundGeo = trackGeo(new THREE.PlaneGeometry(110, 110));
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gravelTex.map,
      bumpMap: gravelTex.bumpMap,
      bumpScale: 0.04,
      roughnessMap: gravelTex.roughnessMap,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle Contact Ambient Occlusion decals under plinth, front steps, and Annex
  const contactAoTex = trackTex(createContactAoTexture());
  const addContactAo = (x: number, z: number, w: number, d: number, opacity = 0.5) => {
    const ao = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, d)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactAoTex,
          transparent: true,
          opacity,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      ),
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(x, 0.008, z);
    scene.add(ao);
  };
  addContactAo(-0.15, 0.25, 22.8, 15.2, 0.42);
  addContactAo(1.35, 7.55, 2.7, 2.1, 0.48);
  addContactAo(10.5, -2.3, 3.2, 3.6, 0.42);
  addContactAo(-3.5, -9.2, 5.2, 3.3, 0.38);

  // Architectural Courtyard Compass Rose (Front = North +Z)
  const compassTex = trackTex(createCompassRoseTexture());
  const compassGroup = new THREE.Group();
  compassGroup.position.set(12.6, 0.024, 8.4);
  compassGroup.rotation.y = Math.PI; // Maps canvas top (N) -> +Z (North), right (E) -> -X (East)
  const compassDisc = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.7, 2.7)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: compassTex,
        transparent: true,
        roughness: 0.72,
        metalness: 0.08,
        depthWrite: false,
      }),
    ),
  );
  compassDisc.rotation.x = -Math.PI / 2;
  compassDisc.receiveShadow = true;
  compassGroup.add(compassDisc);
  scene.add(compassGroup);

  // Subtle reddish laterite earth patch near front steps (as seen in site photo)
  const soilGeo = trackGeo(new THREE.CircleGeometry(2.6, 24));
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8f5f42',
      roughness: 0.96,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.scale.set(1.4, 0.8, 1);
  soil.position.set(1.1, 0.01, 8.1);
  soil.receiveShadow = true;
  scene.add(soil);

  // Terracotta plant pots by steps & corner urn on right plinth ledge (from photo)
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8f4731', roughness: 0.82 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2f5e2e', roughness: 0.76 }));

  const addPottedPlant = (x: number, y: number, z: number, scale = 1, hasLeaves = true) => {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18 * scale, 0.13 * scale, 0.28 * scale, 14)), potMat);
    pot.position.y = 0.14 * scale;
    pot.castShadow = true;
    g.add(pot);
    if (hasLeaves) {
      for (let i = 0; i < 5; i++) {
        const frond = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.13 * scale, 0)), leafMat);
        frond.position.set(Math.sin(i * 1.25) * 0.1 * scale, 0.35 * scale + (i % 2) * 0.06, Math.cos(i * 1.25) * 0.1 * scale);
        frond.castShadow = true;
        g.add(frond);
      }
    }
    g.position.set(x, y, z);
    scene.add(g);
  };

  addPottedPlant(0.15, 0, 7.65, 1.0, true); // left of steps
  addPottedPlant(2.35, 0, 7.05, 0.85, true); // right of steps
  addPottedPlant(-5.2, 0, 7.35, 0.95, true); // by car shed front post
  addPottedPlant(10.12, PLINTH_H, 5.95, 1.15, false); // clay urn on east plinth corner

  // Lush Kerala foliage trees framing rear & sides
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4a3a2f', roughness: 0.9 }));
  const canopyMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: '#2b5329', roughness: 0.84 })),
    trackMat(new THREE.MeshStandardMaterial({ color: '#396932', roughness: 0.82 })),
    trackMat(new THREE.MeshStandardMaterial({ color: '#244723', roughness: 0.86 })),
  ];

  const treeCoords: Array<[number, number, number]> = [
    [-16.5, -6.5, 1.25],
    [-15.0, 2.0, 1.15],
    [-12.5, -13.5, 1.35],
    [-6.0, -15.0, 1.4],
    [1.5, -14.8, 1.35],
    [8.5, -13.5, 1.3],
    [14.5, -9.5, 1.3],
    [15.8, -3.5, 1.15],
  ];

  treeCoords.forEach(([tx, tz, sc], idx) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16 * sc, 0.26 * sc, 4.6 * sc, 8)), trunkMat);
    trunk.position.y = 2.3 * sc;
    trunk.castShadow = true;
    tree.add(trunk);

    const cMat = canopyMats[idx % canopyMats.length];
    for (let b = 0; b < 5; b++) {
      const ang = (b * Math.PI * 2) / 5 + idx * 0.4;
      const puff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry((1.65 + (b % 2) * 0.4) * sc, 1)), cMat);
      puff.position.set(Math.cos(ang) * 0.95 * sc, (4.3 + (b % 2) * 0.75) * sc, Math.sin(ang) * 0.95 * sc);
      puff.scale.set(1.18, 0.82, 1.12);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }
    tree.position.set(tx, 0, tz);
    scene.add(tree);
  });

  // --------------------------------------------------------------------------
  // 3. TWO-TIER PLINTH, WRAP-AROUND GRANITE LEDGE & FRONT STEPS
  // --------------------------------------------------------------------------
  // Main base plinth under house footprint
  const mainPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.7, PLINTH_H - 0.04, 12.2)), plinthMat);
  mainPlinth.position.set(-0.25, (PLINTH_H - 0.04) / 2, 0.0);
  mainPlinth.castShadow = true;
  mainPlinth.receiveShadow = true;
  scene.add(mainPlinth);

  // Extended South & East Verandah Ledge (dark slate riser + speckled black granite top)
  const addGraniteLedge = (x: number, z: number, w: number, d: number) => {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.42, d)), plinthMat);
    base.position.set(x + w / 2, 0.21, z + d / 2);
    base.castShadow = true;
    base.receiveShadow = true;
    scene.add(base);

    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.04, 0.14, d + 0.04)), graniteMat);
    top.position.set(x + w / 2, 0.49, z + d / 2);
    top.castShadow = true;
    top.receiveShadow = true;
    scene.add(top);

    // Subtle step-up lip along house wall base (seen in photo under windows)
    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.1, 0.12, 0.24)), graniteMat);
    trim.position.set(x + w / 2, 0.62, z + 0.12);
    scene.add(trim);
  };

  // South front verandah ledge (Bedroom -> Entrance -> Big Room)
  addGraniteLedge(-10.1, 6.0, 20.6, 0.92);
  // East wrap-around granite ledge (Big Room East up to Old Toilet)
  const eastBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.42, 7.3)), plinthMat);
  eastBase.position.set(9.98, 0.21, 2.45);
  eastBase.castShadow = true;
  eastBase.receiveShadow = true;
  scene.add(eastBase);

  const eastTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.99, 0.14, 7.34)), graniteMat);
  eastTop.position.set(9.98, 0.49, 2.45);
  eastTop.castShadow = true;
  eastTop.receiveShadow = true;
  scene.add(eastTop);

  // Old Toilet (Store) lower dark plinth skirt
  const oldToiletPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.54, 2.34)), plinthMat);
  oldToiletPlinth.position.set(10.45, 0.27, -2.3);
  oldToiletPlinth.castShadow = true;
  oldToiletPlinth.receiveShadow = true;
  scene.add(oldToiletPlinth);

  // Outside Store & Toilet plinth
  const outsidePlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.16, 0.3, 2.36)), plinthMat);
  outsidePlinth.position.set(-3.5, 0.15, -9.2);
  outsidePlinth.receiveShadow = true;
  scene.add(outsidePlinth);

  // 3 Front Speckled Granite Steps aligned with Main Entrance (#1)
  for (let s = 0; s < 3; s++) {
    const stepD = 0.38;
    const stepH = 0.14 * (3 - s);
    const riser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, stepH - 0.06, stepD)), plinthMat);
    riser.position.set(1.35, (stepH - 0.06) / 2, 7.1 + s * stepD);
    riser.castShadow = true;
    riser.receiveShadow = true;
    scene.add(riser);

    const tread = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.69, 0.07, stepD + 0.04)), graniteMat);
    tread.position.set(1.35, stepH - 0.035, 7.1 + s * stepD);
    tread.castShadow = true;
    tread.receiveShadow = true;
    scene.add(tread);
  }

  // --------------------------------------------------------------------------
  // 4. WALL BUILDER MATCHING DRAWING A-01 + PHOTO TRIM DETAILS
  // --------------------------------------------------------------------------
  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    h = WALL_H,
    t = WALL_T,
    yBase = PLINTH_H,
    mat: THREE.Material = wallMat,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const geo = trackGeo(new THREE.BoxGeometry(len, h, t));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x1 + x2) / 2, yBase + h / 2, (z1 + z2) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  const addWallWithOpenings = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    openings: Array<{ tStart: number; tEnd: number; sillH: number; headH: number }>,
    h = WALL_H,
    t = WALL_T,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const totalLen = Math.hypot(dx, dz);
    const ux = dx / totalLen;
    const uz = dz / totalLen;
    const sorted = [...openings].sort((a, b) => a.tStart - b.tStart);
    let cursor = 0;

    for (const op of sorted) {
      if (op.tStart > cursor + 0.01) {
        addWall(x1 + ux * cursor, z1 + uz * cursor, x1 + ux * op.tStart, z1 + uz * op.tStart, h, t);
      }
      if (op.sillH > 0.02) {
        addWall(x1 + ux * op.tStart, z1 + uz * op.tStart, x1 + ux * op.tEnd, z1 + uz * op.tEnd, op.sillH, t, PLINTH_H);
      }
      if (h - op.headH > 0.02) {
        addWall(
          x1 + ux * op.tStart,
          z1 + uz * op.tStart,
          x1 + ux * op.tEnd,
          z1 + uz * op.tEnd,
          h - op.headH,
          t,
          PLINTH_H + op.headH,
        );
      }
      cursor = op.tEnd;
    }

    if (cursor < totalLen - 0.01) {
      addWall(x1 + ux * cursor, z1 + uz * cursor, x2, z2, h, t);
    }
  };

  // Store Room walls
  addWallWithOpenings(-8.1, -6.0, -3.7, -6.0, [{ tStart: 1.4, tEnd: 2.6, sillH: 0.9, headH: 2.25 }], 2.65);
  addWall(-8.1, -6.0, -8.1, -3.4, 2.65);
  addWall(-3.7, -6.0, -3.7, -3.4, WALL_H);
  addWall(-8.1, -3.4, -7.75, -3.4, WALL_H);
  addWall(-6.65, -3.4, -3.7, -3.4, WALL_H);

  // Kitchen walls (with open doorway at NW of Dining Area leading into Kitchen)
  addWall(-10.0, -3.4, -8.1, -3.4, WALL_H);
  addWallWithOpenings(-10.0, -3.4, -10.0, 1.4, [{ tStart: 0.25, tEnd: 1.1, sillH: 0, headH: 2.25 }]);
  addWall(-6.5, -1.35, -6.5, 1.4, 2.35, THIN_T); // Kitchen partial partition
  addWallWithOpenings(-3.7, -3.4, -3.7, 1.4, [{ tStart: 0.15, tEnd: 1.25, sillH: 0, headH: 2.25 }]);
  addWall(-10.0, 1.4, -2.9, 1.4, WALL_H);

  // Bedroom walls
  addWallWithOpenings(-10.0, 1.4, -10.0, 6.0, [{ tStart: 1.7, tEnd: 3.1, sillH: 0.9, headH: 2.25 }]);
  addWallWithOpenings(-10.0, 6.0, -2.9, 6.0, [{ tStart: 2.0, tEnd: 3.7, sillH: 0.9, headH: 2.25 }]);
  addWallWithOpenings(-2.9, 1.4, -2.9, 6.0, [{ tStart: 0.15, tEnd: 1.05, sillH: 0, headH: 2.25 }]);

  // Lobby walls
  addWallWithOpenings(-3.7, -6.0, -1.1, -6.0, [{ tStart: 1.15, tEnd: 2.0, sillH: 0, headH: 2.25 }]);
  addWall(-1.1, -6.0, -1.1, -3.4, WALL_H);
  addWallWithOpenings(-3.7, -3.4, -1.1, -3.4, [{ tStart: 0.95, tEnd: 1.8, sillH: 0, headH: 2.25 }]);

  // Toilet (Small) & WC Basin walls
  addWall(-1.1, -6.0, 2.5, -6.0, WALL_H);
  addWall(0.7, -6.0, 0.7, -4.15, WALL_H, THIN_T);
  addWall(2.5, -6.0, 2.5, -3.4, WALL_H);
  addWallWithOpenings(-1.1, -3.4, 2.5, -3.4, [{ tStart: 1.85, tEnd: 2.6, sillH: 0, headH: 2.25 }]);

  // Solid interior partition wall between Dining Area & Side Room (door at NE end)
  addWallWithOpenings(-1.1, -3.4, -1.1, 1.4, [{ tStart: 0.15, tEnd: 1.05, sillH: 0, headH: 2.25 }]);

  // Open arch beam between Dining Area & Entrance Room
  const beamLineMat = trackMat(new THREE.LineDashedMaterial({ color: '#0e5774', dashSize: 0.18, gapSize: 0.12 }));
  const addOpenBeam = (x1: number, z1: number, x2: number, z2: number) => {
    addWall(x1, z1, x2, z2, 0.48, 0.2, WALL_TOP - 0.48);
    const pts = [new THREE.Vector3(x1, PLINTH_H + 0.03, z1), new THREE.Vector3(x2, PLINTH_H + 0.03, z2)];
    const line = new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(pts)), beamLineMat);
    line.computeLineDistances();
    planOverlayObjects.push(line);
    scene.add(line);
  };
  addOpenBeam(-2.9, 1.4, -1.1, 1.4);

  // Side Room / Entrance wall (#2) & Entrance South wall (#1)
  addWallWithOpenings(-1.1, 1.4, 2.5, 1.4, [{ tStart: 2.0, tEnd: 2.9, sillH: 0, headH: 2.25 }]);
  addWallWithOpenings(-2.9, 6.0, 2.5, 6.0, [
    { tStart: 0.7, tEnd: 2.2, sillH: 0.9, headH: 2.25 },
    { tStart: 3.8, tEnd: 4.7, sillH: 0, headH: 2.25 },
  ]);

  // Back Room & Big Room walls (including door at NW end connecting Side Room to Big Room)
  addWallWithOpenings(2.5, -6.0, 9.5, -6.0, [{ tStart: 2.7, tEnd: 4.3, sillH: 0.9, headH: 2.25 }]);
  addWall(9.5, -6.0, 9.5, -3.4, WALL_H);
  addWallWithOpenings(2.5, -3.4, 9.5, -3.4, [{ tStart: 3.0, tEnd: 3.95, sillH: 0, headH: 2.25 }]);
  addWallWithOpenings(2.5, -3.4, 2.5, 6.0, [
    { tStart: 0.15, tEnd: 1.05, sillH: 0, headH: 2.25 },
    { tStart: 7.9, tEnd: 8.8, sillH: 0, headH: 2.25 },
  ]);
  addWallWithOpenings(2.5, 6.0, 9.5, 6.0, [{ tStart: 2.8, tEnd: 4.4, sillH: 0.9, headH: 2.25 }]);
  addWallWithOpenings(9.5, -3.4, 9.5, 6.0, [
    { tStart: 0.3, tEnd: 1.15, sillH: 0, headH: 2.25 },
    { tStart: 5.4, tEnd: 6.8, sillH: 0.9, headH: 2.25 },
  ]);

  // Old Toilet (Store) walls + photo details (vent louvers, tap pipe)
  addWall(9.5, -3.4, 11.4, -3.4, 2.6);
  addWall(11.4, -3.4, 11.4, -1.2, 2.6);
  addWall(9.5, -1.2, 11.4, -1.2, 2.6);

  // Two small top-corner louver vents on Old Toilet South & East faces (visible in photo)
  for (const vz of [-1.52, -1.85]) {
    const vent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.24)), ironGrillMat);
    vent.position.set(11.41, PLINTH_H + 2.22, vz);
    scene.add(vent);
  }
  const tapPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8)), gableOrnamentMat);
  tapPipe.position.set(11.44, PLINTH_H + 0.32, -2.5);
  scene.add(tapPipe);

  // Outside Store & Toilet
  addWall(-5.5, -10.3, -1.5, -10.3, 2.35, WALL_T, 0.3);
  addWall(-5.5, -8.1, -1.5, -8.1, 2.35, WALL_T, 0.3);
  addWall(-5.5, -10.3, -5.5, -8.1, 2.35, WALL_T, 0.3);
  addWall(-3.5, -10.3, -3.5, -8.1, 2.35, THIN_T, 0.3);
  addWall(-1.5, -10.3, -1.5, -8.1, 2.35, WALL_T, 0.3);

  // Dark charcoal-slate vertical corner pilaster on Big Room SE corner (exact detail from photo!)
  const sePilaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, WALL_H, 0.28)), plinthMat);
  sePilaster.position.set(9.5, PLINTH_H + WALL_H / 2, 6.0);
  sePilaster.castShadow = true;
  scene.add(sePilaster);

  // Horizontal white fluorescent tube light fixture above front veranda (between Main Entrance & Big Room window)
  const tubeLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#fff4dc', emissiveIntensity: 0.15 }),
  );
  const tubeLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.06, 0.07)), tubeLightMat);
  tubeLight.position.set(3.2, PLINTH_H + 2.48, 6.14);
  scene.add(tubeLight);

  // Subtle hanging terracotta entrance wind-chime by Main Entrance (seen in site photo)
  const chimeGroup = new THREE.Group();
  const chimeCord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.68, 6)), potMat);
  chimeCord.position.y = 0.34;
  chimeGroup.add(chimeCord);
  for (let c = 0; c < 3; c++) {
    const bell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.045, 0.1, 8)), potMat);
    bell.position.set(0, 0.1 + c * 0.16, 0);
    chimeGroup.add(bell);
  }
  chimeGroup.position.set(0.25, PLINTH_H + 2.1, 6.24);
  scene.add(chimeGroup);

  // --------------------------------------------------------------------------
  // 5. MAROON-MAHOGANY DOORS, GRILLED WINDOWS & INTERIOR FIXTURES
  // --------------------------------------------------------------------------
  const swingArcMat = trackMat(new THREE.LineDashedMaterial({ color: '#0e5774', dashSize: 0.14, gapSize: 0.1 }));

  for (const d of DOORS) {
    const dx = d.x2 - d.x1;
    const dz = d.z2 - d.z1;
    const wDoor = Math.hypot(dx, dz);
    const dirX = dx / wDoor;
    const dirZ = dz / wDoor;

    const hx = d.hingeAt === 'start' ? d.x1 : d.x2;
    const hz = d.hingeAt === 'start' ? d.z1 : d.z2;
    const vx = d.hingeAt === 'start' ? dirX : -dirX;
    const vz = d.hingeAt === 'start' ? dirZ : -dirZ;
    const px = -vz * d.swingDir;
    const pz = vx * d.swingDir;

    // Timber door frame jambs + head
    const angle = -Math.atan2(dz, dx);
    const frameGroup = new THREE.Group();
    frameGroup.position.set((d.x1 + d.x2) / 2, PLINTH_H, (d.z1 + d.z2) / 2);
    frameGroup.rotation.y = angle;
    for (const jx of [-wDoor / 2 + 0.03, wDoor / 2 - 0.03]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.24, WALL_T + 0.03)), timberMat);
      jamb.position.set(jx, 1.12, 0);
      frameGroup.add(jamb);
    }
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wDoor, 0.07, WALL_T + 0.03)), timberMat);
    head.position.set(0, 2.21, 0);
    frameGroup.add(head);
    scene.add(frameGroup);

    // Open wooden door panel
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wDoor - 0.04, 2.16, 0.05)), timberMat);
    leaf.position.set(hx + (px * wDoor) / 2, PLINTH_H + 1.08, hz + (pz * wDoor) / 2);
    leaf.rotation.y = -Math.atan2(pz, px);
    leaf.castShadow = true;
    scene.add(leaf);

    // 90-degree floor swing arc (for Plan/Translucent inspection)
    const arcPts: THREE.Vector3[] = [];
    const a0 = Math.atan2(vz, vx);
    const a1 = Math.atan2(pz, px);
    let deltaA = a1 - a0;
    if (deltaA > Math.PI) deltaA -= Math.PI * 2;
    if (deltaA < -Math.PI) deltaA += Math.PI * 2;
    for (let i = 0; i <= 18; i++) {
      const a = a0 + (deltaA * i) / 18;
      arcPts.push(new THREE.Vector3(hx + Math.cos(a) * wDoor, PLINTH_H + 0.035, hz + Math.sin(a) * wDoor));
    }
    const arc = new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(arcPts)), swingArcMat);
    arc.computeLineDistances();
    planOverlayObjects.push(arc);
    scene.add(arc);
  }

  // Grilled Maroon-Mahogany Kerala Windows
  for (const w of WINDOWS) {
    const dx = w.x2 - w.x1;
    const dz = w.z2 - w.z1;
    const len = Math.hypot(dx, dz);
    const winH = w.headY - w.sillY;
    const winGroup = new THREE.Group();
    winGroup.position.set((w.x1 + w.x2) / 2, PLINTH_H + (w.sillY + w.headY) / 2, (w.z1 + w.z2) / 2);
    winGroup.rotation.y = -Math.atan2(dz, dx);

    // Outer frame
    const topFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, WALL_T + 0.04)), timberMat);
    topFrame.position.y = winH / 2 - 0.04;
    winGroup.add(topFrame);

    const botFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, WALL_T + 0.04)), timberMat);
    botFrame.position.y = -winH / 2 + 0.04;
    winGroup.add(botFrame);

    for (let b = 0; b <= w.bays; b++) {
      const mx = -len / 2 + (len * b) / w.bays;
      const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, winH, WALL_T + 0.03)), timberMat);
      mullion.position.x = mx;
      mullion.castShadow = true;
      winGroup.add(mullion);
    }

    // Horizontal security grill bars (cast crisp sunlight grill shadows into rooms!)
    for (let g = 1; g <= 5; g++) {
      const gy = -winH / 2 + (winH * g) / 6;
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len - 0.08, 0.022, 0.022)), ironGrillMat);
      bar.position.set(0, gy, 0.04);
      bar.castShadow = true;
      winGroup.add(bar);
    }

    // Recessed clear glass pane (lets sun rays pass cleanly while catching sky reflection)
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len - 0.06, winH - 0.08, 0.022)), windowGlassMat);
    winGroup.add(glass);

    scene.add(winGroup);
  }

  // Interior fixtures from Drawing A-01
  const fixtureMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 }));
  const porcelainMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }));

  // Chimney
  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 2.8, 0.65)), fixtureMat);
  chimney.position.set(-9.66, PLINTH_H + 1.4, -1.25);
  chimney.castShadow = true;
  scene.add(chimney);

  // Gas Stove + 2 burners
  const stove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.85, 0.72)), porcelainMat);
  stove.position.set(-5.15, PLINTH_H + 0.425, 0.92);
  stove.castShadow = true;
  stove.receiveShadow = true;
  scene.add(stove);
  for (const bx of [-5.65, -4.65]) {
    const burner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 16)), fixtureMat);
    burner.position.set(bx, PLINTH_H + 0.87, 0.92);
    scene.add(burner);
  }

  // Attic Ladder (#6)
  for (let r = 0; r < 6; r++) {
    const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.07, 0.12)), timberMat);
    rung.position.set(-3.2, PLINTH_H + 0.15 + r * 0.24, -1.1 + r * 0.22);
    rung.castShadow = true;
    scene.add(rung);
  }

  // WC Basin (#7)
  const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.48, 18)), porcelainMat);
  basin.position.set(1.12, PLINTH_H + 0.24, -5.35);
  basin.castShadow = true;
  scene.add(basin);

  // Warm interior point lights (illuminated gradually during Golden Hour & Dusk)
  const addInteriorLight = (x: number, z: number) => {
    const pt = new THREE.PointLight('#ffaa4c', 0, 14, 1.65);
    pt.position.set(x, PLINTH_H + 2.2, z);
    scene.add(pt);
    interiorGlowLights.push(pt);
  };
  addInteriorLight(-0.2, 4.2); // Entrance Room
  addInteriorLight(6.0, 3.6); // Big Room
  addInteriorLight(-6.2, 4.2); // Bedroom
  addInteriorLight(-2.4, -1.2); // Dining Area
  addInteriorLight(0.7, -1.2); // Side Room
  addInteriorLight(6.0, -4.6); // Back Room

  // --------------------------------------------------------------------------
  // 6. AUTHENTIC KERALA HIPPED CLAY-TILE ROOF, CARVED GABLE & CONTEXT SHEDS
  // --------------------------------------------------------------------------
  const roofGroup = new THREE.Group();
  roofObjects.push(roofGroup);
  scene.add(roofGroup);

  // Main Hipped Roof coordinates (generous 0.85m eaves over main house)
  const rx0 = -10.85;
  const rx1 = 10.35;
  const rz0 = -6.8;
  const rz1 = 6.9;
  const eaveY = 3.24;
  const ridgeY = 6.08;
  const ridgeX0 = -4.2;
  const ridgeX1 = 3.7;
  const ridgeZ = 0.05;

  const sw = new THREE.Vector3(rx0, eaveY, rz1);
  const se = new THREE.Vector3(rx1, eaveY, rz1);
  const ne = new THREE.Vector3(rx1, eaveY, rz0);
  const nw = new THREE.Vector3(rx0, eaveY, rz0);
  const rW = new THREE.Vector3(ridgeX0, ridgeY, ridgeZ);
  const rE = new THREE.Vector3(ridgeX1, ridgeY, ridgeZ);

  const mainRoofMesh = buildRoofSlopeMesh(
    [
      // South slope
      [sw, se, rE],
      [sw, rE, rW],
      // East hip slope
      [se, ne, rE],
      // North slope
      [ne, nw, rW],
      [ne, rW, rE],
      // West hip slope
      [nw, sw, rW],
    ],
    clayTileMat,
    0.42,
    trackGeo,
  );
  roofGroup.add(mainRoofMesh);

  // Dark underside soffit ceiling under main eaves
  const soffitMesh = buildRoofSlopeMesh(
    [
      [sw, rE, se],
      [sw, rW, rE],
      [se, rE, ne],
      [ne, rW, nw],
      [ne, rE, rW],
      [nw, rW, sw],
    ],
    soffitTimberMat,
    0.2,
    trackGeo,
  );
  soffitMesh.position.y = -0.05;
  soffitMesh.castShadow = false;
  roofGroup.add(soffitMesh);

  // Sculpted segmented clay ridge & hip cap tiles along top ridge + 4 diagonal hips
  const addRidgeBeam = (p1: THREE.Vector3, p2: THREE.Vector3, radius = 0.13) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.85, radius, len, 8)), ridgeCapMat);
    beam.position.copy(p1).addScaledVector(dir, 0.5);
    beam.position.y += 0.06;
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    beam.castShadow = true;
    roofGroup.add(beam);

    // Subtle overlapping half-round clay ridge collar joints
    const unitDir = dir.clone().normalize();
    const step = 0.42;
    const count = Math.floor(len / step);
    for (let i = 1; i < count; i++) {
      const collar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.07, 8)),
        ridgeCapMat,
      );
      collar.position.copy(p1).addScaledVector(unitDir, i * step);
      collar.position.y += 0.07;
      collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unitDir);
      roofGroup.add(collar);
    }
  };
  addRidgeBeam(rW, rE, 0.15);
  addRidgeBeam(sw, rW, 0.12);
  addRidgeBeam(se, rE, 0.12);
  addRidgeBeam(ne, rE, 0.12);
  addRidgeBeam(nw, rW, 0.12);

  // Exposed wooden rafter tails protruding cleanly under South & East eaves (as in photo!)
  for (let x = rx0 + 0.5; x <= rx1 - 0.5; x += 0.95) {
    const rS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.82)), soffitTimberMat);
    rS.position.set(x, eaveY + 0.06, rz1 - 0.42);
    rS.rotation.x = 0.36;
    roofGroup.add(rS);
  }
  for (let z = rz0 + 0.5; z <= rz1 - 0.5; z += 0.95) {
    const rEave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.12, 0.08)), soffitTimberMat);
    rEave.position.set(rx1 - 0.42, eaveY + 0.06, z);
    rEave.rotation.z = -0.36;
    roofGroup.add(rEave);
  }

  // Projecting Front Entrance Gable Canopy (Poomukham / Carved Mukhappu over Main Entrance!)
  const gx0 = -0.15;
  const gx1 = 2.85;
  const gxMid = (gx0 + gx1) / 2; // 1.35 (aligned over Main Entrance #1 & steps)
  const gzBack = 5.35;
  const gzFront = 7.72;
  const gEaveY = 3.22;
  const gPeakY = 4.38;

  const gBL = new THREE.Vector3(gx0, gEaveY, gzBack);
  const gFL = new THREE.Vector3(gx0, gEaveY, gzFront);
  const gBR = new THREE.Vector3(gx1, gEaveY, gzBack);
  const gFR = new THREE.Vector3(gx1, gEaveY, gzFront);
  const gPeakF = new THREE.Vector3(gxMid, gPeakY, gzFront);
  const gPeakB = new THREE.Vector3(gxMid, gPeakY, gzBack);

  const gableRoof = buildRoofSlopeMesh(
    [
      [gFL, gPeakF, gPeakB],
      [gFL, gPeakB, gBL],
      [gPeakF, gFR, gBR],
      [gPeakF, gBR, gPeakB],
    ],
    clayTileMat,
    0.45,
    trackGeo,
  );
  roofGroup.add(gableRoof);
  addRidgeBeam(gPeakB, gPeakF, 0.11);

  // Carved white wooden gable triangle & openwork Kerala fretwork (Mukhappu)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(gx0 + 0.06, gEaveY);
  gableShape.lineTo(gxMid, gPeakY - 0.05);
  gableShape.lineTo(gx1 - 0.06, gEaveY);
  gableShape.closePath();

  const gablePanel = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.05, bevelEnabled: false })),
    gableOrnamentMat,
  );
  gablePanel.position.set(0, 0, gzFront - 0.12);
  gablePanel.castShadow = true;
  roofGroup.add(gablePanel);

  // Traditional carved openwork vertical struts & finial on front mukhappu
  for (let s = -3; s <= 3; s++) {
    const sx = gxMid + s * 0.34;
    const maxH = (1 - Math.abs(s) / 4.2) * (gPeakY - gEaveY - 0.12);
    const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, Math.max(0.18, maxH), 0.04)), soffitTimberMat);
    strut.position.set(sx, gEaveY + maxH / 2 + 0.03, gzFront - 0.05);
    roofGroup.add(strut);
  }
  const apexFinial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.24, 6)), gableOrnamentMat);
  apexFinial.position.set(gxMid, gPeakY + 0.12, gzFront - 0.04);
  roofGroup.add(apexFinial);

  // Decorative scalloped bargeboard teeth & finial drop on front gable
  for (let i = -5; i <= 5; i++) {
    const t = i / 5;
    const bx = gxMid + t * 1.42;
    const by = gPeakY - Math.abs(t) * (gPeakY - gEaveY) - 0.08;
    const drop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.16, 4)), gableOrnamentMat);
    drop.rotation.x = Math.PI;
    drop.position.set(bx, by, gzFront + 0.01);
    roofGroup.add(drop);
  }

  // Cantilever support brackets under front entrance canopy
  for (const bx of [0.15, 2.55]) {
    const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.09, 1.45)), ironGrillMat);
    brace.position.set(bx, gEaveY - 0.25, 6.72);
    brace.rotation.x = -0.35;
    roofGroup.add(brace);
  }

  // Old Toilet (Store) Flat Concrete Roof Slab (with moss weathering + dish from photo!)
  const oldToiletRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.16, 2.85)), flatConcreteRoofMat);
  oldToiletRoof.position.set(10.55, 3.24, -2.3);
  oldToiletRoof.castShadow = true;
  oldToiletRoof.receiveShadow = true;
  roofGroup.add(oldToiletRoof);

  // Satellite Dish on Old Toilet roof (seen on right of photo)
  const dishGroup = new THREE.Group();
  const dishMount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8)), ironGrillMat);
  dishMount.position.y = 0.26;
  dishGroup.add(dishMount);
  const dishReflector = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.45, 16, 10, 0, Math.PI * 2, 0, 0.65)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4, side: THREE.DoubleSide })),
  );
  dishReflector.position.set(0, 0.48, 0.05);
  dishReflector.rotation.x = 0.85;
  dishReflector.rotation.z = -0.35;
  dishGroup.add(dishReflector);
  dishGroup.position.set(10.2, 3.32, -1.65);
  roofGroup.add(dishGroup);

  // Front East-Facing V-Shaped (Pitched/Gabled) Car Shed in front-left courtyard (matching site photo!)
  const csX0 = -11.5;
  const csX1 = -6.0;
  const csXMid = (csX0 + csX1) / 2; // -8.75
  const csZ0 = 7.05;
  const csZ1 = 12.25;
  const csZMid = (csZ0 + csZ1) / 2; // 9.65
  const csEaveY = 2.46;
  const csRidgeY = 3.22;

  const csNW = new THREE.Vector3(csX0, csEaveY, csZ0);
  const csSW = new THREE.Vector3(csX0, csEaveY, csZ1);
  const csNE = new THREE.Vector3(csX1, csEaveY, csZ0);
  const csSE = new THREE.Vector3(csX1, csEaveY, csZ1);
  const csRW = new THREE.Vector3(csX0, csRidgeY, csZMid);
  const csRE = new THREE.Vector3(csX1, csRidgeY, csZMid);

  const carShedRoof = buildRoofSlopeMesh(
    [
      // North slope (adjacent to Bedroom front)
      [csNW, csNE, csRE],
      [csNW, csRE, csRW],
      // South slope
      [csSE, csSW, csRW],
      [csSE, csRW, csRE],
    ],
    sheetRoofMat,
    0.55,
    trackGeo,
  );
  roofGroup.add(carShedRoof);

  // Ridge cap running East–West along car shed apex
  addRidgeBeam(csRW, csRE, 0.08);

  // Steel pipe support posts & East-facing gable trusses for front car shed
  const steelPipeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#58636b', roughness: 0.45, metalness: 0.65 }));
  const csPostPositions: Array<[number, number]> = [
    [csX0 + 0.25, csZ0 + 0.25],
    [csX1 - 0.25, csZ0 + 0.25],
    [csX0 + 0.25, csZ1 - 0.25],
    [csX1 - 0.25, csZ1 - 0.25],
  ];
  for (const [px, pz] of csPostPositions) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, csEaveY, 10)), steelPipeMat);
    post.position.set(px, csEaveY / 2, pz);
    post.castShadow = true;
    scene.add(post);

    const footing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.24)), plinthMat);
    footing.position.set(px, 0.07, pz);
    scene.add(footing);
  }

  // Steel truss purlins, rafters & cross-tie beams beneath East-facing pitched car shed
  const csHalfSpan = (csZ1 - csZ0) / 2;
  const csRise = csRidgeY - csEaveY;
  const csRafterLen = Math.hypot(csHalfSpan - 0.2, csRise);
  const csPitch = Math.atan2(csRise, csHalfSpan - 0.2);

  for (const tx of [csX0 + 0.25, csXMid, csX1 - 0.25]) {
    const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, csZ1 - csZ0 - 0.4)), steelPipeMat);
    tie.position.set(tx, csEaveY - 0.03, csZMid);
    roofGroup.add(tie);

    const kingPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, csRise, 0.04)), steelPipeMat);
    kingPost.position.set(tx, (csEaveY + csRidgeY) / 2, csZMid);
    roofGroup.add(kingPost);

    // Sloped North & South truss rafters
    const nRafter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.045, csRafterLen)), steelPipeMat);
    nRafter.position.set(tx, (csEaveY + csRidgeY) / 2 - 0.02, (csZ0 + 0.2 + csZMid) / 2);
    nRafter.rotation.x = -csPitch;
    roofGroup.add(nRafter);

    const sRafter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.045, csRafterLen)), steelPipeMat);
    sRafter.position.set(tx, (csEaveY + csRidgeY) / 2 - 0.02, (csZMid + csZ1 - 0.2) / 2);
    sRafter.rotation.x = csPitch;
    roofGroup.add(sRafter);
  }
  for (const ez of [csZ0 + 0.25, csZ1 - 0.25]) {
    const eaveBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(csX1 - csX0, 0.06, 0.06)), steelPipeMat);
    eaveBeam.position.set(csXMid, csEaveY - 0.03, ez);
    roofGroup.add(eaveBeam);
  }

  // White scalloped decorative fascia along the East & West V-shaped gable bargeboards (exact match to photo!)
  const gableEdgeLen = Math.hypot(csHalfSpan, csRise);
  const gablePitch = Math.atan2(csRise, csHalfSpan);
  for (const [fx, sign] of [
    [csX1, 1],
    [csX0, -1],
  ] as const) {
    // North half of V-gable (rises from csZ0 to csZMid)
    const nBarge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.11, gableEdgeLen)), gableOrnamentMat);
    nBarge.position.set(fx + sign * 0.01, (csEaveY + csRidgeY) / 2 - 0.04, (csZ0 + csZMid) / 2);
    nBarge.rotation.x = -gablePitch;
    roofGroup.add(nBarge);

    // South half of V-gable (descends from csZMid to csZ1)
    const sBarge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.11, gableEdgeLen)), gableOrnamentMat);
    sBarge.position.set(fx + sign * 0.01, (csEaveY + csRidgeY) / 2 - 0.04, (csZMid + csZ1) / 2);
    sBarge.rotation.x = gablePitch;
    roofGroup.add(sBarge);

    // Scalloped teeth following the V-shaped gable slopes
    for (let i = 1; i <= 18; i++) {
      const u = i / 19; // 0..1 across full North->South span
      const z = csZ0 + u * (csZ1 - csZ0);
      const ySlope = csRidgeY - Math.abs(u - 0.5) * 2 * csRise;
      const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.12, 4)), gableOrnamentMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(fx + sign * 0.01, ySlope - 0.14, z);
      roofGroup.add(tooth);
    }
  }

  // --------------------------------------------------------------------------
  // 6B. BLACK MAHINDRA XUV 3XO PARKED INSIDE FRONT CAR SHED (FACING EAST)
  // --------------------------------------------------------------------------
  const suvGroup = new THREE.Group();
  suvGroup.position.set(csXMid + 0.35, 0, csZMid + 0.1);
  suvGroup.rotation.y = Math.PI / 2 - 0.04; // Parked facing East (+X) out of the shed into the courtyard

  const suvBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#111418',
      roughness: 0.24,
      metalness: 0.65,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  const suvCladdingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e2226', roughness: 0.78, metalness: 0.08 }),
  );
  const suvGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0d151c',
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    }),
  );
  const suvTrimSilverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.35, metalness: 0.75 }),
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.88 }));
  const alloyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c4cbd4', roughness: 0.28, metalness: 0.82 }));
  const drlMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f0f8ff', emissive: '#dbeafe', emissiveIntensity: 0.55 }),
  );
  const tailBarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#991b1b', emissive: '#dc2626', emissiveIntensity: 0.45 }),
  );

  // Side-profile sculpted SUV body silhouette (XUV 3XO compact upright proportions: ~4.0m long x 1.82m wide)
  const suvShape = new THREE.Shape();
  suvShape.moveTo(-1.95, 0.28);
  suvShape.lineTo(1.92, 0.28); // lower sill
  suvShape.lineTo(1.98, 0.58); // front bumper
  suvShape.lineTo(1.88, 0.92); // upright nose
  suvShape.lineTo(1.12, 1.04); // hood
  suvShape.lineTo(0.52, 1.54); // raked windshield
  suvShape.lineTo(-1.42, 1.54); // flat compact SUV roof
  suvShape.lineTo(-1.82, 1.05); // crisp rear hatch
  suvShape.lineTo(-1.96, 0.62); // rear bumper
  suvShape.closePath();

  const bodyExtrude = new THREE.ExtrudeGeometry(suvShape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyExtrude.center();
  // Rotate so length (+X in shape) aligns with +Z (facing South out of car shed)
  const suvBodyMesh = new THREE.Mesh(trackGeo(bodyExtrude), suvBodyMat);
  suvBodyMesh.rotation.y = -Math.PI / 2;
  suvBodyMesh.position.set(0, 0.92, 0);
  suvBodyMesh.castShadow = true;
  suvBodyMesh.receiveShadow = true;
  suvGroup.add(suvBodyMesh);

  // Cabin greenhouse glass wrap (proud of 1.84m beveled body width so side windows stay crisp)
  const cabinGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.36, 1.84)), suvGlassMat);
  cabinGlass.position.set(0, 1.32, -0.44);
  suvGroup.add(cabinGlass);

  // Front windshield angled glass
  const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.05, 0.72)), suvGlassMat);
  windshield.position.set(0, 1.33, 0.84);
  windshield.rotation.x = 0.66;
  suvGroup.add(windshield);

  // Lower black bumper cladding & front/rear silver skid plates
  const frontBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.24, 0.16)), suvCladdingMat);
  frontBumper.position.set(0, 0.38, 1.98);
  suvGroup.add(frontBumper);
  const frontSkid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.11, 0.08)), suvTrimSilverMat);
  frontSkid.position.set(0, 0.32, 2.05);
  suvGroup.add(frontSkid);

  // Signature XUV 3XO front gloss-black grille & C-shaped LED DRLs
  const frontGrille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.22, 0.06)), suvCladdingMat);
  frontGrille.position.set(0, 0.78, 2.02);
  suvGroup.add(frontGrille);
  for (const sx of [-0.66, 0.66]) {
    const drl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.06)), drlMat);
    drl.position.set(sx, 0.8, 2.02);
    suvGroup.add(drl);
  }

  // Rear connected infinity LED tail-light bar + KL 17 Z 1258 plate
  const rearBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.08, 0.05)), tailBarMat);
  rearBar.position.set(0, 0.94, -2.01);
  suvGroup.add(rearBar);

  const plateMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.11, 0.03)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })),
  );
  plateMesh.position.set(0, 0.56, 2.06);
  suvGroup.add(plateMesh);

  // Roof rails & subtle rear spoiler
  for (const rx of [-0.62, 0.62]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 1.55)), suvTrimSilverMat);
    rail.position.set(rx, 1.59, -0.35);
    suvGroup.add(rail);
  }
  const spoiler = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.07, 0.22)), suvBodyMat);
  spoiler.position.set(0, 1.55, -1.48);
  suvGroup.add(spoiler);

  // Side wing mirrors
  for (const mx of [-0.94, 0.94]) {
    const mirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.14)), suvBodyMat);
    mirror.position.set(mx, 1.06, 0.55);
    suvGroup.add(mirror);
  }

  // 4 Multi-part SUV alloy wheels grounded flush on y = 0
  const wheelR = 0.34;
  const wheelW = 0.22;
  const wheelPositions: Array<[number, number]> = [
    [-0.84, 1.24],
    [0.84, 1.24],
    [-0.84, -1.24],
    [0.84, -1.24],
  ];
  for (const [wx, wz] of wheelPositions) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, wheelR, wz);

    const tire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 20)), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, wheelW + 0.02, 12)), alloyMat);
    rim.rotation.z = Math.PI / 2;
    wheel.add(rim);

    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, wheelW + 0.03, 10)), suvBodyMat);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    // Wheel arch cladding ring
    const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.39, 0.045, 6, 12, Math.PI)), suvCladdingMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.x = wx > 0 ? 0.04 : -0.04;
    wheel.add(arch);

    suvGroup.add(wheel);
  }

  scene.add(suvGroup);
  addContactAo(csXMid + 0.35, csZMid + 0.1, 4.4, 2.4, 0.55);

  // Compact Scooter parked beside the XUV 3XO near the NE car shed post (seen in site photo)
  const scooterGroup = new THREE.Group();
  scooterGroup.position.set(csX1 - 1.25, 0, csZ0 + 0.95);
  scooterGroup.rotation.y = Math.PI / 2 - 0.12;
  const scootBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.45 }));
  const scootDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.12, 1.15)), scootBodyMat);
  scootDeck.position.set(0, 0.28, 0);
  scootDeck.castShadow = true;
  scooterGroup.add(scootDeck);
  const scootApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.58, 0.2)), scootBodyMat);
  scootApron.position.set(0, 0.62, 0.42);
  scootApron.rotation.x = -0.18;
  scootApron.castShadow = true;
  scooterGroup.add(scootApron);
  const scootSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.14, 0.65)), tireMat);
  scootSeat.position.set(0, 0.68, -0.22);
  scooterGroup.add(scootSeat);
  const scootHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8)), alloyMat);
  scootHandle.rotation.z = Math.PI / 2;
  scootHandle.position.set(0, 0.96, 0.36);
  scooterGroup.add(scootHandle);
  for (const wz of [-0.46, 0.46]) {
    const sw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 14)), tireMat);
    sw.rotation.z = Math.PI / 2;
    sw.position.set(0, 0.18, wz);
    sw.castShadow = true;
    scooterGroup.add(sw);
  }
  scene.add(scooterGroup);

  // --------------------------------------------------------------------------
  // 7. CLICKABLE ROOM FLOORS, ZONE PLATES, FLOOR LABELS & R3 CALLOUT DISCS
  // --------------------------------------------------------------------------
  const zoneTextures: Record<RoofZoneType, THREE.CanvasTexture> = {
    concrete: trackTex(createZoneOverlayTexture('concrete', maxAniso)),
    wooden: trackTex(createZoneOverlayTexture('wooden', maxAniso)),
    asbestos: trackTex(createZoneOverlayTexture('asbestos', maxAniso)),
    unmarked: trackTex(createZoneOverlayTexture('unmarked', maxAniso)),
  };

  for (const room of ROOMS_DATA) {
    const r = room.rects[0];
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    const floorY = room.id === 'front-veranda' ? 0.5 : room.id === 'veranda-narrow' || room.id.endsWith('outside') ? 0.31 : PLINTH_H + 0.015;

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: interiorFloorTex,
        color: '#f5f1e8',
        roughness: 0.72,
        metalness: 0.04,
        emissive: new THREE.Color('#0e5774'),
        emissiveIntensity: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    const floorMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(r.w - 0.08, r.d - 0.08)), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(cx, floorY, cz);
    floorMesh.receiveShadow = true;
    floorMesh.userData.roomId = room.id;
    scene.add(floorMesh);

    roomFloorMats.set(room.id, floorMat);
    raycastTargets.push(floorMesh);

    // Selection perimeter outline
    const hw = (r.w - 0.16) / 2;
    const hd = (r.d - 0.16) / 2;
    const ringGeo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(cx - hw, floorY + 0.025, cz - hd),
        new THREE.Vector3(cx + hw, floorY + 0.025, cz - hd),
        new THREE.Vector3(cx + hw, floorY + 0.025, cz + hd),
        new THREE.Vector3(cx - hw, floorY + 0.025, cz + hd),
      ]),
    );
    const ringMat = trackMat(new THREE.LineBasicMaterial({ color: '#0e5774', transparent: true, opacity: 0 }));
    const ring = new THREE.LineLoop(ringGeo, ringMat);
    scene.add(ring);
    roomOutlineLines.set(room.id, ring);

    // Translucent Drawing A-01 zone plate (shown in Translucent Roof mode)
    if (room.roofType !== 'unmarked') {
      const zMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: zoneTextures[room.roofType],
          transparent: true,
          opacity: 0.42,
          roughness: 0.7,
          depthWrite: false,
        }),
      );
      const zPlate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(r.w - 0.12, r.d - 0.12)), zMat);
      zPlate.rotation.x = -Math.PI / 2;
      zPlate.position.set(cx, WALL_TOP - 0.06, cz);
      zPlate.visible = false;
      zonePlateMaterials.push(zMat);
      planOverlayObjects.push(zPlate);
      scene.add(zPlate);
    }

    // Crisp floor room name decal (shown in Translucent / Open Plan modes)
    const labelW = Math.min(3.5, Math.max(1.5, r.w * 0.8));
    const labelH = labelW * (192 / 512);
    const labelTex = trackTex(createFloorLabelTexture(room.name, room.drawingTag));
    const labelMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(labelW, labelH)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: labelTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
        }),
      ),
    );
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.set(room.labelPos[0], floorY + 0.02, room.labelPos[1]);
    planOverlayObjects.push(labelMesh);
    scene.add(labelMesh);
  }

  // Revision R3 numbered callout discs (1–7)
  for (const rev of REVISION_R3_ITEMS) {
    if (!rev.position) continue;
    const discTex = trackTex(createRevisionDiscTexture(rev.id));
    const disc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.32, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: discTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
        }),
      ),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(rev.position[0], PLINTH_H + 0.04, rev.position[1]);
    planOverlayObjects.push(disc);
    scene.add(disc);
  }

  // Apply initial tuning values immediately
  const applyTuning = (tuning: LookTuning) => {
    const wt = tuning.wallTone;
    wallMat.color.setRGB(0.95 + wt * 0.04, 0.94 + wt * 0.015, 0.91 - wt * 0.045);

    const rw = tuning.roofWeathering;
    clayTileMat.color.setRGB(0.92 - rw * 0.2, 0.85 - rw * 0.2, 0.81 - rw * 0.2);

    const td = tuning.timberDarkness;
    const tb = 1.15 - td * 0.45;
    timberMat.color.setRGB(tb, tb * 0.96, tb * 0.94);
  };
  applyTuning(initialTuning);

  return {
    raycastTargets,
    roofMaterials,
    roofObjects,
    planOverlayObjects,
    zonePlateMaterials,
    roomFloorMats,
    roomOutlineLines,
    wallMat,
    clayTileMat,
    timberMat,
    windowGlassMat,
    tubeLightMat,
    skyDomeMat,
    interiorGlowLights,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
