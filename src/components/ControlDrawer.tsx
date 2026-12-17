import React, { useMemo } from 'react';
import {
  Camera,
  ChevronRight,
  DoorOpen,
  FileText,
  ImagePlus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_LOOK_TUNING,
  LookTuning,
  MODELING_ASSUMPTIONS,
  REVISION_R3_ITEMS,
  ROOF_ZONE_META,
  ROOMS_DATA,
  SCHEDULE_NOTE,
} from '../data/floorPlan';

export type DrawerTab = 'tuning' | 'compare' | 'notes';

interface ControlDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  onClose: () => void;
  tuning: LookTuning;
  onChangeTuning: (next: LookTuning) => void;
  selectedRoomId: string;
  onSelectRoomAndFocus: (roomId: string) => void;
  compareImageSrc: string | null;
  compareActive: boolean;
  onToggleCompareActive: (next: boolean) => void;
  onLoadCompareFile: (file: File) => void;
  onLoadBundledPhoto: () => void;
  onClearCompare: () => void;
}

export const ControlDrawer: React.FC<ControlDrawerProps> = ({
  open,
  activeTab,
  onChangeTab,
  onClose,
  tuning,
  onChangeTuning,
  selectedRoomId,
  onSelectRoomAndFocus,
  compareImageSrc,
  compareActive,
  onToggleCompareActive,
  onLoadCompareFile,
  onLoadBundledPhoto,
  onClearCompare,
}) => {
  const selectedRoom = useMemo(
    () => ROOMS_DATA.find((r) => r.id === selectedRoomId) ?? ROOMS_DATA[0],
    [selectedRoomId],
  );

  const selectedRevisions = useMemo(
    () => REVISION_R3_ITEMS.filter((rev) => selectedRoom.revisionIds.includes(rev.id)),
    [selectedRoom],
  );

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onLoadCompareFile(file);
    e.target.value = '';
  };

  return (
    <aside
      aria-label="Architectural look tuning, photo comparison, and revision notes"
      className="fixed top-16 right-3 bottom-3 sm:right-4 sm:bottom-4 z-30 w-[calc(100vw-1.5rem)] sm:w-[376px] bg-white/95 border border-[#0e5774]/20 rounded-lg shadow-xl flex flex-col overflow-hidden"
    >
      {/* Drawer Header & Tabs */}
      <div className="bg-[#0e5774] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeTab('tuning')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'tuning' ? 'bg-white text-[#0e5774]' : 'text-white/85 hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Look</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('compare')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'compare' ? 'bg-white text-[#0e5774]' : 'text-white/85 hover:bg-white/10'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('notes')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'notes' ? 'bg-white text-[#0e5774]' : 'text-white/85 hover:bg-white/10'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Plan &amp; Notes</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Collapse panel"
          className="p-1.5 rounded text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Drawer Content */}
      <div className="flex-1 overflow-y-auto arch-scroll p-4 space-y-5">
        {activeTab === 'tuning' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Real-Time Look Tuning
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adjust plaster, clay-tile patina, timber, and daylight balance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeTuning(DEFAULT_LOOK_TUNING)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#0e5774] hover:bg-[#0e5774]/10 rounded transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-4">
              {/* Wall Tone */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="tune-wall" className="font-medium text-slate-700">
                    Wall Plaster Tone
                  </label>
                  <span className="tabular-nums text-slate-500">
                    {tuning.wallTone > 0 ? `+${tuning.wallTone.toFixed(2)}` : tuning.wallTone.toFixed(2)}
                  </span>
                </div>
                <input
                  id="tune-wall"
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={tuning.wallTone}
                  onChange={(e) => onChangeTuning({ ...tuning, wallTone: Number(e.target.value) })}
                  className="w-full arch-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Crisp Lime White</span>
                  <span>Warm Aged Plaster</span>
                </div>
              </div>

              {/* Roof Weathering */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="tune-roof" className="font-medium text-slate-700">
                    Roof Weathering &amp; Tile Patina
                  </label>
                  <span className="tabular-nums text-slate-500">
                    {Math.round(tuning.roofWeathering * 100)}%
                  </span>
                </div>
                <input
                  id="tune-roof"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={tuning.roofWeathering}
                  onChange={(e) => onChangeTuning({ ...tuning, roofWeathering: Number(e.target.value) })}
                  className="w-full arch-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Fresh Terracotta</span>
                  <span>Weathered Kerala Moss</span>
                </div>
              </div>

              {/* Timber Darkness */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="tune-timber" className="font-medium text-slate-700">
                    Timber &amp; Window Frame Tone
                  </label>
                  <span className="tabular-nums text-slate-500">
                    {Math.round(tuning.timberDarkness * 100)}%
                  </span>
                </div>
                <input
                  id="tune-timber"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={tuning.timberDarkness}
                  onChange={(e) => onChangeTuning({ ...tuning, timberDarkness: Number(e.target.value) })}
                  className="w-full arch-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Russet Mahogany</span>
                  <span>Deep Dark Teak</span>
                </div>
              </div>

              {/* Sunlight Intensity */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="tune-sun" className="font-medium text-slate-700">
                    Sunlight Intensity
                  </label>
                  <span className="tabular-nums text-slate-500">
                    {tuning.sunlightIntensity.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="tune-sun"
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={tuning.sunlightIntensity}
                  onChange={(e) => onChangeTuning({ ...tuning, sunlightIntensity: Number(e.target.value) })}
                  className="w-full arch-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Soft Overcast</span>
                  <span>Bright Tropical Sun</span>
                </div>
              </div>
            </div>

            <hr className="border-slate-200" />

            <div className="text-xs text-slate-600 leading-relaxed space-y-1.5">
              <div className="font-semibold text-slate-800">Observed Exterior Materials</div>
              <p>
                Mangalore clay-tile hipped roof, carved white entrance gable fascia (mukhappu), dark
                charcoal-slate plinth &amp; corner trim, speckled black granite verandah ledge, and
                maroon-mahogany grilled windows.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Side-by-Side Photo Compare
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Load any photo from your device locally in the browser (via FileReader, zero upload)
                or use the bundled house photo alongside the 3D Photo Match view.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-[#0e5774] hover:bg-[#0b465e] rounded-md transition-colors cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Load Local Photo (FileReader)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={onLoadBundledPhoto}
                className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0e5774] bg-[#0e5774]/8 hover:bg-[#0e5774]/14 border border-[#0e5774]/25 rounded-md transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Compare with Attached House Photo</span>
              </button>
            </div>

            {compareImageSrc && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleCompareActive(!compareActive)}
                    className={`flex-1 px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      compareActive
                        ? 'bg-[#0e5774] text-white border-[#0e5774]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {compareActive ? 'Side-by-Side Split: Active' : 'Show Side-by-Side Split'}
                  </button>
                  <button
                    type="button"
                    onClick={onClearCompare}
                    title="Clear comparison photo"
                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-md overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={compareImageSrc}
                    alt="Reference Kerala house photograph preview"
                    className="w-full h-44 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-5">
            {/* Selected Room Summary */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Selected Room</span>
                <span className="tabular-nums font-medium text-[#0e5774]">
                  {selectedRoom.doorsCount}D / {selectedRoom.windowsCount}W
                </span>
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                {selectedRoom.name}
              </h2>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: ROOF_ZONE_META[selectedRoom.roofType].hex }}
                  aria-hidden="true"
                />
                <span>{ROOF_ZONE_META[selectedRoom.roofType].label}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500">{selectedRoom.drawingTag}</span>
              </div>

              <ul className="mt-3 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {selectedRoom.openingsSummary.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-[#0e5774] shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
                {selectedRoom.structuralNotes.map((line, i) => (
                  <li key={`n-${i}`} className="flex items-start gap-2 text-slate-600">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              {selectedRevisions.length > 0 && (
                <div className="mt-3 space-y-2">
                  {selectedRevisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex items-start gap-2.5 p-2.5 rounded bg-slate-50 border border-slate-200"
                    >
                      <span className="tabular-nums w-5 h-5 rounded-full border border-red-600 text-red-600 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {rev.id}
                      </span>
                      <div className="text-xs">
                        <div className="font-semibold text-slate-900">{rev.title}</div>
                        <div className="text-slate-600">{rev.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <hr className="border-slate-200" />

            {/* Room Directory */}
            <div>
              <h3 className="font-display text-xs font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                <DoorOpen className="w-3.5 h-3.5 text-[#0e5774]" />
                <span>Drawing A-01 Rooms (Click to Inspect)</span>
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {ROOMS_DATA.map((room) => {
                  const active = room.id === selectedRoomId;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => onSelectRoomAndFocus(room.id)}
                      className={`text-left px-2.5 py-1.5 text-xs rounded border flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0e5774] text-white border-[#0e5774]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0e5774]/50'
                      }`}
                    >
                      <span className="truncate">{room.name}</span>
                      <ChevronRight className="w-3 h-3 shrink-0 opacity-70" />
                    </button>
                  );
                })}
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* Revision R3 Schedule (1-8) */}
            <div>
              <h3 className="font-display text-xs font-semibold text-slate-900 mb-2">
                Revision R3 Schedule (Items 1–8)
              </h3>
              <div className="space-y-1.5">
                {REVISION_R3_ITEMS.map((rev) => (
                  <div key={rev.id} className="flex items-start gap-2 text-xs">
                    <span className="tabular-nums font-semibold text-red-600 w-4 shrink-0">
                      #{rev.id}
                    </span>
                    <div className="text-slate-700">
                      <span className="font-medium text-slate-900">{rev.title}: </span>
                      {rev.description}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] text-[#0e5774] bg-[#0e5774]/8 border border-[#0e5774]/20 rounded p-2.5">
                {SCHEDULE_NOTE}
              </p>
            </div>

            <hr className="border-slate-200" />

            {/* Transparent Visual & Elevation Assumptions */}
            <div>
              <h3 className="font-display text-xs font-semibold text-slate-900 mb-2">
                Modeling &amp; Elevation Assumptions
              </h3>
              <div className="space-y-2.5">
                {MODELING_ASSUMPTIONS.map((item, idx) => (
                  <div key={idx} className="text-xs leading-relaxed">
                    <div className="font-semibold text-slate-800">{item.area}</div>
                    <p className="text-slate-600 mt-0.5">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
