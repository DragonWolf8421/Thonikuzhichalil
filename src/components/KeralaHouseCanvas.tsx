import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  LightingPreset,
  LookTuning,
  RoofMode,
} from '../data/floorPlan';
import { buildKeralaHouseScene, HouseSceneHandle } from '../scene/buildHouseScene';

interface KeralaHouseCanvasProps {
  activePreset: CameraPresetId;
  presetNonce: number;
  roofMode: RoofMode;
  lightingPreset: LightingPreset;
  tuning: LookTuning;
  selectedRoomId: string;
  onSelectRoom: (roomId: string) => void;
  onHoverRoom: (roomId: string | null) => void;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

const ATMOSPHERE_CONFIG: Record<
  LightingPreset,
  {
    skyHex: string;
    fogNear: number;
    fogFar: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunPos: [number, number, number];
    sunBaseIntensity: number;
    rimColor: string;
    rimIntensity: number;
    exposure: number;
    interiorGlow: number;
    glassEmissive: number;
  }
> = {
  daylight: {
    skyHex: '#dce6e5',
    fogNear: 34,
    fogFar: 92,
    hemiSky: '#f0f7f6',
    hemiGround: '#877d6d',
    hemiIntensity: 0.95,
    sunColor: '#fff8ec',
    sunPos: [16, 26, 18],
    sunBaseIntensity: 1.55,
    rimColor: '#cfe5ea',
    rimIntensity: 0.45,
    exposure: 1.06,
    interiorGlow: 0,
    glassEmissive: 0.02,
  },
  golden: {
    skyHex: '#e6d8c5',
    fogNear: 30,
    fogFar: 86,
    hemiSky: '#ffebd2',
    hemiGround: '#6e5742',
    hemiIntensity: 0.78,
    sunColor: '#ffbe73',
    sunPos: [24, 9.5, 19],
    sunBaseIntensity: 1.95,
    rimColor: '#b7cedb',
    rimIntensity: 0.35,
    exposure: 1.02,
    interiorGlow: 0.8,
    glassEmissive: 0.25,
  },
  dusk: {
    skyHex: '#182838',
    fogNear: 24,
    fogFar: 74,
    hemiSky: '#436485',
    hemiGround: '#1a1e24',
    hemiIntensity: 0.55,
    sunColor: '#8eb4d9',
    sunPos: [-14, 18, 12],
    sunBaseIntensity: 0.45,
    rimColor: '#3e6282',
    rimIntensity: 0.35,
    exposure: 0.96,
    interiorGlow: 6.5,
    glassEmissive: 1.45,
  },
};

export const KeralaHouseCanvas: React.FC<KeralaHouseCanvasProps> = ({
  activePreset,
  presetNonce,
  roofMode,
  lightingPreset,
  tuning,
  selectedRoomId,
  onSelectRoom,
  onHoverRoom,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const roofModeRef = useRef<RoofMode>(roofMode);
  const lightingRef = useRef<LightingPreset>(lightingPreset);
  const tuningRef = useRef<LookTuning>(tuning);
  const selectedRoomRef = useRef<string>(selectedRoomId);
  const hoveredRoomRef = useRef<string | null>(null);

  const requestRenderRef = useRef<(() => void) | null>(null);
  const applyPresetRef = useRef<((id: CameraPresetId) => void) | null>(null);
  const applyVisualStateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    roofModeRef.current = roofMode;
    applyVisualStateRef.current?.();
    requestRenderRef.current?.();
  }, [roofMode]);

  useEffect(() => {
    lightingRef.current = lightingPreset;
    applyVisualStateRef.current?.();
    requestRenderRef.current?.();
  }, [lightingPreset]);

  useEffect(() => {
    tuningRef.current = tuning;
    applyVisualStateRef.current?.();
    requestRenderRef.current?.();
  }, [tuning]);

  useEffect(() => {
    selectedRoomRef.current = selectedRoomId;
    requestRenderRef.current?.();
  }, [selectedRoomId]);

  useEffect(() => {
    applyPresetRef.current?.(activePreset);
  }, [activePreset, presetNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = container.clientWidth || 960;
      const height = container.clientHeight || 640;
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError('WebGL rendering context was interrupted. Reload or use the Notes panel.');
      };
      const handleContextRestored = () => {
        setWebglError(null);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const atmInit = ATMOSPHERE_CONFIG[lightingRef.current];
      scene.background = new THREE.Color(atmInit.skyHex);
      scene.fog = new THREE.Fog(atmInit.skyHex, atmInit.fogNear, atmInit.fogFar);

      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      // Perspective camera initialized at Photo Match View
      const initPreset = CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
      const camera = new THREE.PerspectiveCamera(initPreset.fov, width / height, 0.25, 160);
      camera.position.set(...initPreset.position);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...initPreset.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.minDistance = 4;
      controls.maxDistance = 48;
      controls.update();

      // Lights
      const hemiLight = new THREE.HemisphereLight(atmInit.hemiSky, atmInit.hemiGround, atmInit.hemiIntensity);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(atmInit.sunColor, atmInit.sunBaseIntensity);
      sunLight.position.set(...atmInit.sunPos);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 70;
      sunLight.shadow.camera.left = -20;
      sunLight.shadow.camera.right = 20;
      sunLight.shadow.camera.top = 18;
      sunLight.shadow.camera.bottom = -18;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(atmInit.rimColor, atmInit.rimIntensity);
      rimLight.position.set(-16, 12, -16);
      scene.add(rimLight);

      // Build the Kerala House 3D Scene
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const house: HouseSceneHandle = buildKeralaHouseScene(scene, maxAniso, tuningRef.current);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Sync material & atmosphere tuning immediately without rebuilding scene
      const applyVisualState = () => {
        const t = tuningRef.current;
        const atm = ATMOSPHERE_CONFIG[lightingRef.current];

        scene.background = new THREE.Color(atm.skyHex);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set(atm.skyHex);
          scene.fog.near = atm.fogNear;
          scene.fog.far = atm.fogFar;
        }

        hemiLight.color.set(atm.hemiSky);
        hemiLight.groundColor.set(atm.hemiGround);
        hemiLight.intensity = atm.hemiIntensity;

        sunLight.color.set(atm.sunColor);
        sunLight.position.set(...atm.sunPos);
        sunLight.intensity = atm.sunBaseIntensity * t.sunlightIntensity;

        rimLight.color.set(atm.rimColor);
        rimLight.intensity = atm.rimIntensity;

        renderer.toneMappingExposure = atm.exposure;

        // Interior warm spill in Golden Hour / Dusk
        house.interiorGlowLights.forEach((pt) => {
          pt.intensity = atm.interiorGlow;
        });
        house.windowGlassMat.emissiveIntensity = atm.glassEmissive;

        // Look-tuning sliders
        house.wallMat.color.setRGB(
          0.95 + t.wallTone * 0.04,
          0.94 + t.wallTone * 0.015,
          0.91 - t.wallTone * 0.045,
        );
        house.clayTileMat.color.setRGB(
          0.92 - t.roofWeathering * 0.22,
          0.85 - t.roofWeathering * 0.21,
          0.81 - t.roofWeathering * 0.21,
        );
        const tb = 1.15 - t.timberDarkness * 0.45;
        house.timberMat.color.setRGB(tb, tb * 0.96, tb * 0.94);

        // Roof mode visibility
        const rm = roofModeRef.current;
        const showRoofGroup = rm !== 'open';
        house.roofObjects.forEach((obj) => {
          obj.visible = showRoofGroup;
        });
        house.roofMaterials.forEach((mat) => {
          mat.opacity = rm === 'translucent' ? 0.24 : 1.0;
          mat.depthWrite = rm === 'full';
        });

        house.planOverlayObjects.forEach((obj) => {
          obj.visible = rm !== 'full';
        });
        house.zonePlateMaterials.forEach((mat) => {
          mat.opacity = rm === 'translucent' ? 0.44 : 0;
        });
      };

      applyVisualStateRef.current = applyVisualState;
      applyVisualState();

      // Animation / on-demand render controller
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let camTransition = false;
      let targetFov = initPreset.fov;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function stepScene(dt: number): boolean {
        let keep = false;

        if (camTransition) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 7.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 7.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 7.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 7.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 7.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 7.5, dt);
          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, dt);
            camera.updateProjectionMatrix();
          }

          if (
            camera.position.distanceTo(_targetPos) < 0.05 &&
            controls.target.distanceTo(_targetLook) < 0.05
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
            camTransition = false;
          } else {
            keep = true;
          }
        }

        // Room hover/select highlights (only subtle floor highlight when open/translucent)
        const sel = selectedRoomRef.current;
        const hov = hoveredRoomRef.current;
        const showRoomHighlight = roofModeRef.current !== 'full';

        house.roomFloorMats.forEach((mat, rId) => {
          const isSel = rId === sel;
          const isHov = rId === hov;
          if (!showRoomHighlight) {
            mat.emissiveIntensity = 0;
          } else {
            mat.emissiveIntensity = isSel ? 0.24 : isHov ? 0.1 : 0;
          }
        });

        house.roomOutlineLines.forEach((line, rId) => {
          const mat = line.material as THREE.LineBasicMaterial;
          mat.opacity = showRoomHighlight ? (rId === sel ? 0.95 : rId === hov ? 0.45 : 0) : 0;
        });

        const ctrlDirty = controls.update();
        return keep || Boolean(ctrlDirty);
      }

      function requestRender() {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          renderDirty = false;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          const keep = stepScene(dt);
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || keep) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      requestRenderRef.current = requestRender;

      applyPresetRef.current = (id: CameraPresetId) => {
        const preset = CAMERA_PRESETS.find((p) => p.id === id);
        if (!preset) return;
        _targetPos.set(...preset.position);
        _targetLook.set(...preset.target);
        targetFov = preset.fov;
        camTransition = true;
        requestRender();
      };

      controls.addEventListener('start', () => {
        camTransition = false;
      });
      controls.addEventListener('change', () => {
        requestRender();
      });

      // Raycasting for room selection (works best in Open/Translucent modes)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downXY = { x: 0, y: 0 };
      let lastHoverCheck = 0;

      const updatePointer = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const pickRoom = (): string | null => {
        if (roofModeRef.current === 'full') return null;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(house.raycastTargets, false);
        for (const hit of hits) {
          const rId = hit.object.userData.roomId as string | undefined;
          if (rId) return rId;
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        downXY = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 6) return;
        updatePointer(e);
        const hitRoom = pickRoom();
        if (hitRoom) onSelectRoom(hitRoom);
      };

      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverCheck < 45) return;
        lastHoverCheck = now;
        updatePointer(e);
        const hitRoom = pickRoom();
        renderer.domElement.style.cursor = hitRoom ? 'pointer' : 'grab';
        if (hoveredRoomRef.current !== hitRoom) {
          hoveredRoomRef.current = hitRoom;
          onHoverRoom(hitRoom);
          requestRender();
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || 960;
        const h = container.clientHeight || 640;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      const resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);

      requestRender();

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        house.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Unable to initialize 3D WebGL viewer on this device.',
      );
      return undefined;
    }
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#e8eeef] p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-lg p-6 text-center shadow-sm">
          <h2 className="font-display text-base font-semibold text-slate-900">
            3D Viewport Unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-600">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none"
      aria-label="Interactive 3D architectural model of the old Kerala house"
    />
  );
};
