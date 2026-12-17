/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode, useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Moon,
  SlidersHorizontal,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  DEFAULT_LOOK_TUNING,
  LightingPreset,
  LookTuning,
  RoofMode,
  ROOMS_DATA,
} from './data/floorPlan';
import { KeralaHouseCanvas } from './components/KeralaHouseCanvas';
import { ControlDrawer, DrawerTab } from './components/ControlDrawer';

// React Error Boundary for graceful WebGL / rendering recovery
class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Viewer error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#e8eeef] p-6">
          <div className="max-w-md bg-white border border-[#0e5774]/20 rounded-lg p-6 text-center shadow-sm">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Unable to Render 3D Scene
            </h2>
            <p className="mt-2 text-xs text-slate-600">
              {this.state.message || 'WebGL is unavailable on this browser.'}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const BUNDLED_HOUSE_PHOTO = '/assets/aistudio/WhatsApp_Image_2026-12-17_at_21.38.18_6c69419e.jpeg';

const ROOM_TO_PRESET: Record<string, CameraPresetId> = {
  'entrance-room': 'room-entrance',
  dining: 'room-dining',
  kitchen: 'room-kitchen',
  'side-room': 'room-side',
  'big-room': 'room-big',
  'back-room': 'room-back',
};

export default function App() {
  const [activePreset, setActivePreset] = useState<CameraPresetId>('photo-match');
  const [presetNonce, setPresetNonce] = useState(0);
  const [roofMode, setRoofMode] = useState<RoofMode>('full');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('daylight');
  const [tuning, setTuning] = useState<LookTuning>(DEFAULT_LOOK_TUNING);

  const [selectedRoomId, setSelectedRoomId] = useState<string>('entrance-room');
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('notes');
  const [cameraBarCollapsed, setCameraBarCollapsed] = useState(false);

  // Client-side FileReader comparison state (no backend upload)
  const [compareImageSrc, setCompareImageSrc] = useState<string | null>(BUNDLED_HOUSE_PHOTO);
  const [compareActive, setCompareActive] = useState(false);

  const activeRoomName = useMemo(() => {
    const id = hoveredRoomId ?? selectedRoomId;
    return ROOMS_DATA.find((r) => r.id === id)?.name ?? 'Entrance Room';
  }, [hoveredRoomId, selectedRoomId]);

  const handleSelectPreset = (id: CameraPresetId) => {
    setActivePreset(id);
    setPresetNonce((n) => n + 1);

    const cfg = CAMERA_PRESETS.find((p) => p.id === id);
    if (cfg?.recommendedRoofMode) {
      setRoofMode(cfg.recommendedRoofMode);
    }

    const matchingRoom = Object.entries(ROOM_TO_PRESET).find(([, pId]) => pId === id)?.[0];
    if (matchingRoom) {
      setSelectedRoomId(matchingRoom);
    }
  };

  const handleSelectRoomFromCanvas = (roomId: string) => {
    setSelectedRoomId(roomId);
    setDrawerTab('notes');
    setDrawerOpen(true);
  };

  const handleSelectRoomAndFocus = (roomId: string) => {
    setSelectedRoomId(roomId);
    if (roofMode === 'full') {
      setRoofMode('open');
    }
    const preset = ROOM_TO_PRESET[roomId];
    if (preset) {
      setActivePreset(preset);
      setPresetNonce((n) => n + 1);
    }
  };

  const handleLoadCompareFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompareImageSrc(reader.result);
        setCompareActive(true);
        setActivePreset('photo-match');
        setPresetNonce((n) => n + 1);
        setRoofMode('full');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadBundledPhoto = () => {
    setCompareImageSrc(BUNDLED_HOUSE_PHOTO);
    setCompareActive(true);
    setActivePreset('photo-match');
    setPresetNonce((n) => n + 1);
    setRoofMode('full');
  };

  const exteriorPresets = CAMERA_PRESETS.filter((p) => p.category === 'exterior');
  const roomPresets = CAMERA_PRESETS.filter((p) => p.category === 'room');

  return (
    <div className="h-dvh w-screen relative overflow-hidden bg-[#dce6e5] select-none">
      {/* ================================================================== */}
      {/* FULL-BLEED 3D VIEWPORT (OR SIDE-BY-SIDE PHOTO COMPARE SPLIT)       */}
      {/* ================================================================== */}
      <div className="w-full h-full flex flex-col md:flex-row">
        {compareActive && compareImageSrc && (
          <div className="relative w-full md:w-1/2 h-1/2 md:h-full bg-slate-900 border-b md:border-b-0 md:border-r border-[#0e5774]/30 shrink-0">
            <img
              src={compareImageSrc}
              alt="Reference photograph of the old Kerala house"
              className="w-full h-full object-contain bg-slate-950"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-16 left-3 bg-white/95 border border-[#0e5774]/20 px-2.5 py-1 rounded text-xs font-medium text-slate-800 flex items-center gap-2 shadow-sm">
              <Camera className="w-3.5 h-3.5 text-[#0e5774]" />
              <span>Reference Photo</span>
              <button
                type="button"
                onClick={() => setCompareActive(false)}
                title="Close split photo"
                className="ml-1 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="relative flex-1 min-w-0 min-h-0">
          <SceneErrorBoundary>
            <KeralaHouseCanvas
              activePreset={activePreset}
              presetNonce={presetNonce}
              roofMode={roofMode}
              lightingPreset={lightingPreset}
              tuning={tuning}
              selectedRoomId={selectedRoomId}
              onSelectRoom={handleSelectRoomFromCanvas}
              onHoverRoom={setHoveredRoomId}
            />
          </SceneErrorBoundary>
        </div>
      </div>

      {/* ================================================================== */}
      {/* TOP ARCHITECTURAL HUD OVERLAY (TITLE PLATE + ROOF & ATMOSPHERE)    */}
      {/* ================================================================== */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-wrap items-start justify-between gap-2.5">
        {/* Compact Drawing Title Plate (Noto Serif Condensed) */}
        <div className="pointer-events-auto bg-white/95 border border-[#0e5774]/25 rounded-md shadow-sm px-3.5 py-2 flex items-center gap-3">
          <div>
            <div className="font-plate text-sm sm:text-base font-bold tracking-wide text-[#0e5774] leading-tight">
              Drawing A-01 · Rev R3
            </div>
            <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <span>Old Kerala Residence</span>
              {roofMode !== 'full' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0e5774]">{activeRoomName}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Roof Toggle + Lighting Atmosphere + Drawer Trigger */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* 3-State Roof Toggle */}
          <div
            role="group"
            aria-label="Roof visibility mode"
            className="bg-white/95 border border-[#0e5774]/20 rounded-md shadow-sm p-1 flex items-center gap-0.5"
          >
            {(
              [
                { id: 'full', label: 'Full Roof', icon: Layers },
                { id: 'translucent', label: 'Cutaway', icon: Eye },
                { id: 'open', label: 'Open Plan', icon: EyeOff },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRoofMode(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  roofMode === id
                    ? 'bg-[#0e5774] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Lighting / Atmosphere Presets */}
          <div
            role="group"
            aria-label="Lighting atmosphere"
            className="bg-white/95 border border-[#0e5774]/20 rounded-md shadow-sm p-1 flex items-center gap-0.5"
          >
            {(
              [
                { id: 'daylight', label: 'Daylight', icon: Sun },
                { id: 'golden', label: 'Golden', icon: Sunset },
                { id: 'dusk', label: 'Dusk', icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLightingPreset(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  lightingPreset === id
                    ? 'bg-[#0e5774] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Look Tuning / Compare / Notes Drawer Button */}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border shadow-sm transition-colors cursor-pointer whitespace-nowrap ${
              drawerOpen
                ? 'bg-[#0e5774] text-white border-[#0e5774]'
                : 'bg-white/95 text-[#0e5774] border-[#0e5774]/25 hover:bg-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{drawerOpen ? 'Close Panel' : 'Tune · Compare · Notes'}</span>
          </button>
        </div>
      </header>

      {/* ================================================================== */}
      {/* BOTTOM CAMERA PRESET DOCK (COLLAPSIBLE, NON-OBSTRUCTIVE)           */}
      {/* ================================================================== */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw]">
        <button
          type="button"
          onClick={() => setCameraBarCollapsed((c) => !c)}
          className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#0e5774] bg-white/95 border border-[#0e5774]/20 rounded-t-md shadow-xs hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {cameraBarCollapsed ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
          <span>{cameraBarCollapsed ? 'Show Camera Views' : 'Hide Camera Views'}</span>
        </button>

        {!cameraBarCollapsed && (
          <div className="bg-white/95 border border-[#0e5774]/20 rounded-lg shadow-md px-2.5 py-2 flex flex-wrap items-center justify-center gap-2">
            {/* Exterior & Plan Views */}
            <div className="flex items-center gap-1">
              {exteriorPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    activePreset === p.id
                      ? 'bg-[#0e5774] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>

            <div className="hidden sm:block h-5 w-px bg-slate-200" aria-hidden="true" />

            {/* Room Focus Views */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              <span className="text-[11px] font-medium text-slate-400 mr-0.5 hidden md:inline">
                Rooms:
              </span>
              {roomPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    activePreset === p.id
                      ? 'bg-[#0e5774] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* COLLAPSIBLE LOOK-TUNING, PHOTO COMPARE & PLAN NOTES DRAWER         */}
      {/* ================================================================== */}
      <ControlDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onChangeTab={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        tuning={tuning}
        onChangeTuning={setTuning}
        selectedRoomId={selectedRoomId}
        onSelectRoomAndFocus={handleSelectRoomAndFocus}
        compareImageSrc={compareImageSrc}
        compareActive={compareActive}
        onToggleCompareActive={setCompareActive}
        onLoadCompareFile={handleLoadCompareFile}
        onLoadBundledPhoto={handleLoadBundledPhoto}
        onClearCompare={() => {
          setCompareActive(false);
          setCompareImageSrc(null);
        }}
      />
    </div>
  );
}
