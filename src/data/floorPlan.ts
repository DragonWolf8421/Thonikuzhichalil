export type RoofZoneType = 'concrete' | 'wooden' | 'asbestos' | 'unmarked';
export type RoofMode = 'full' | 'translucent' | 'open';
export type LightingPreset = 'daylight' | 'golden' | 'dusk';
export type SolarPhase =
  | 'Dawn'
  | 'Morning'
  | 'Late Morning'
  | 'Solar Noon'
  | 'Afternoon'
  | 'Golden Hour'
  | 'Dusk / Evening';

export const SOLAR_TIME_MIN = 330; // 05:30 AM
export const SOLAR_TIME_MAX = 1140; // 07:00 PM
export const LIGHTING_PRESET_MINUTES: Record<LightingPreset, number> = {
  daylight: 620, // 10:20 AM
  golden: 1055, // 05:35 PM
  dusk: 1120, // 06:40 PM
};

export interface SolarState {
  minutes: number;
  clockText: string;
  phase: SolarPhase;
  elevationDeg: number;
  azimuthDeg: number; // 0 = North (+Z), 90 = East (-X), 180 = South (-Z), 270 = West (+X)
  sunPosition: [number, number, number];
  sunDirection: [number, number, number];
  daylightFactor: number;
  warmthFactor: number;
  eveningFactor: number;
}

export function formatClockTime(totalMinutes: number): string {
  const clamped = Math.max(SOLAR_TIME_MIN, Math.min(SOLAR_TIME_MAX, Math.round(totalMinutes)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function getSolarPhase(minutes: number): SolarPhase {
  if (minutes < 395) return 'Dawn';
  if (minutes < 570) return 'Morning';
  if (minutes < 690) return 'Late Morning';
  if (minutes < 810) return 'Solar Noon';
  if (minutes < 990) return 'Afternoon';
  if (minutes < 1105) return 'Golden Hour';
  return 'Dusk / Evening';
}

/**
 * Computes realistic Kerala (~10.5 deg N) sun vector for a North-facing house (+Z = North).
 * Compass axes in right-handed Three.js space (+Y up):
 *   North = +Z, East = -X, South = -Z, West = +X.
 */
export function computeSolarState(minutes: number): SolarState {
  const m = Math.max(SOLAR_TIME_MIN, Math.min(SOLAR_TIME_MAX, minutes));
  const sunrise = 370; // ~06:10 AM
  const sunset = 1105; // ~06:25 PM
  const daySpan = sunset - sunrise;

  const rawDayT = (m - sunrise) / daySpan;
  const clampedDayT = Math.max(0, Math.min(1, rawDayT));

  const maxElevRad = (76 * Math.PI) / 180;
  const elevRad = rawDayT <= 0 || rawDayT >= 1 ? 0 : Math.sin(clampedDayT * Math.PI) * maxElevRad;
  const elevationDeg = Math.round((elevRad * 180) / Math.PI);

  const arcAngle = clampedDayT * Math.PI;
  const horiz = Math.cos(elevRad);
  const dirX = -Math.cos(arcAngle) * horiz; // East (-X) -> West (+X)
  const dirZ = -Math.sin(arcAngle) * Math.max(0.24, horiz * 0.92); // Slight South (-Z) tropical arc
  const dirY = Math.max(0.055, Math.sin(elevRad));

  const len = Math.hypot(dirX, dirY, dirZ);
  const ux = dirX / len;
  const uy = dirY / len;
  const uz = dirZ / len;

  const radius = 34;
  const azRad = Math.atan2(-ux, uz);
  const azimuthDeg = Math.round(((azRad * 180) / Math.PI + 360) % 360);

  const daylightFactor =
    m <= sunrise - 20
      ? 0
      : m >= sunset + 20
        ? 0
        : m < sunrise + 40
          ? (m - (sunrise - 20)) / 60
          : m > sunset - 45
            ? (sunset + 20 - m) / 65
            : 1;

  const morningWarmth = Math.exp(-Math.pow((m - 405) / 65, 2));
  const eveningWarmth = Math.exp(-Math.pow((m - 1065) / 70, 2));
  const warmthFactor = Math.min(1, Math.max(morningWarmth, eveningWarmth));

  const eveningFactor =
    m <= sunset - 55
      ? 0
      : m >= sunset + 20
        ? 1
        : Math.pow((m - (sunset - 55)) / 75, 1.4);

  return {
    minutes: m,
    clockText: formatClockTime(m),
    phase: getSolarPhase(m),
    elevationDeg,
    azimuthDeg,
    sunPosition: [ux * radius, Math.max(1.8, uy * radius), uz * radius],
    sunDirection: [ux, uy, uz],
    daylightFactor: Math.max(0, Math.min(1, daylightFactor)),
    warmthFactor,
    eveningFactor: Math.max(0, Math.min(1, eveningFactor)),
  };
}

export type CameraPresetId =
  | 'photo-match'
  | 'isometric'
  | 'top-plan'
  | 'room-entrance'
  | 'room-dining'
  | 'room-kitchen'
  | 'room-side'
  | 'room-big'
  | 'room-back';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  category: 'exterior' | 'room';
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  recommendedRoofMode?: RoofMode;
}

export interface RevisionItem {
  id: number;
  title: string;
  description: string;
  rooms: string[];
  position?: [number, number];
}

export interface DoorSpec {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  hingeAt: 'start' | 'end';
  swingDir: 1 | -1;
  isExterior?: boolean;
  label: string;
}

export interface WindowSpec {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  bays: number;
  sillY: number;
  headY: number;
  label: string;
}

export interface RoomRect {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface RoomData {
  id: string;
  name: string;
  drawingTag: string;
  roofType: RoofZoneType;
  rects: RoomRect[];
  labelPos: [number, number];
  doorsCount: number;
  windowsCount: number;
  openingsSummary: string[];
  structuralNotes: string[];
  revisionIds: number[];
  scheduleNote?: string;
}

export interface LookTuning {
  wallTone: number; // -1 (cooler off-white) to +1 (warmer aged lime)
  roofWeathering: number; // 0 (cleaner terracotta) to 1 (heavier Kerala moss/soot patina)
  timberDarkness: number; // 0 (lighter mahogany) to 1 (deep weathered dark teak/maroon)
  sunlightIntensity: number; // 0.6 to 1.6
}

export const DEFAULT_LOOK_TUNING: LookTuning = {
  wallTone: 0.15,
  roofWeathering: 0.55,
  timberDarkness: 0.45,
  sunlightIntensity: 1.05,
};

export const ROOF_ZONE_META: Record<
  RoofZoneType,
  {
    label: string;
    shortLabel: string;
    hex: string;
    description: string;
  }
> = {
  concrete: {
    label: 'Concrete Roof',
    shortLabel: 'Concrete',
    hex: '#0e5774',
    description: 'Stippled dot hatch in Drawing A-01 (Bedroom & Big Room)',
  },
  wooden: {
    label: 'Wooden Roof / Ceiling',
    shortLabel: 'Wooden Ceiling',
    hex: '#8c5a37',
    description: 'Diagonal hatch in Drawing A-01 (Entrance, Side & Dining)',
  },
  asbestos: {
    label: 'Asbestos Sheet Roof',
    shortLabel: 'Asbestos Sheet',
    hex: '#4e6773',
    description: 'Vertical rib hatch in Drawing A-01 (Store Room & Narrow Veranda)',
  },
  unmarked: {
    label: 'Unhatched / Secondary',
    shortLabel: 'Secondary',
    hex: '#94a3b8',
    description: 'Unhatched in Drawing A-01 (Kitchen, Lobby, WCs, Back Room, Old Toilet)',
  },
};

export const SCHEDULE_NOTE =
  'Dining to lobby wall remains solid; other doors as before. Windows shown as triple line.';

export const REVISION_R3_ITEMS: RevisionItem[] = [
  {
    id: 1,
    title: 'Main entrance',
    description: 'Single door, aligned straight across from side-room door',
    rooms: ['entrance-room', 'front-veranda'],
    position: [0.65, 5.2],
  },
  {
    id: 2,
    title: 'Side room to entrance room',
    description: 'Door set between marked limits, east of centre',
    rooms: ['side-room', 'entrance-room'],
    position: [0.75, 0.9],
  },
  {
    id: 3,
    title: 'Kitchen to store room',
    description: 'Open passage (no door), set in from store west wall',
    rooms: ['kitchen', 'store-room'],
    position: [-7.2, -2.75],
  },
  {
    id: 4,
    title: 'Dining to kitchen',
    description: 'Open wall',
    rooms: ['dining', 'kitchen'],
    position: [-4.25, -0.75],
  },
  {
    id: 5,
    title: 'Dining to side room',
    description: 'Open wall',
    rooms: ['dining', 'side-room'],
    position: [-0.55, -2.55],
  },
  {
    id: 6,
    title: 'Attic ladder',
    description: 'Moved to west side of dining, as marked',
    rooms: ['dining'],
    position: [-2.45, -0.45],
  },
  {
    id: 7,
    title: 'WC basin',
    description: 'Moved to west side of WC',
    rooms: ['wc-basin', 'toilet-small'],
    position: [1.75, -5.25],
  },
  {
    id: 8,
    title: 'Store room roof',
    description: 'Relabelled asbestos sheet roof',
    rooms: ['store-room'],
  },
];

export const ROOMS_DATA: RoomData[] = [
  {
    id: 'entrance-room',
    name: 'Entrance Room',
    drawingTag: '(Small, narrow) · (Wooden roof)',
    roofType: 'wooden',
    rects: [{ x: -2.9, z: 1.4, w: 5.4, d: 4.6 }],
    labelPos: [-0.2, 3.7],
    doorsCount: 4,
    windowsCount: 1,
    openingsSummary: [
      '1 Main Entrance single door on South exterior wall (swings North into room)',
      '1 Interior door on North-East wall to Side Room (aligned with Main Entrance)',
      '1 Interior door on West wall to Bedroom (swings West into Bedroom)',
      '1 Interior door on East wall to Big Room (swings East into Big Room)',
      '1 Open arch threshold on North-West boundary to Dining',
      '1 Wide 3-bay maroon timber window with security grills on South wall',
    ],
    structuralNotes: [
      'Topped by the carved front gable canopy (mukhappu) projecting over the 3-step speckled granite entrance stair.',
      'Plinth steps up from the gravel courtyard with dark charcoal masonry face and speckled black granite sit-out ledge.',
      'Interior ceiling marked as wooden roof/ceiling under the main hipped Mangalore clay-tile roof.',
    ],
    revisionIds: [1, 2],
  },
  {
    id: 'dining',
    name: 'Dining Area',
    drawingTag: '(Wooden roof) · (Open arch)',
    roofType: 'wooden',
    rects: [{ x: -3.7, z: -3.4, w: 2.6, d: 4.8 }],
    labelPos: [-2.4, -1.6],
    doorsCount: 2,
    windowsCount: 0,
    openingsSummary: [
      '1 Interior door on North wall to Lobby (swings South into Dining)',
      '1 Interior door at North-East end to Side Room (swings East into Side Room)',
      '1 Open doorway (no door) at North-West end into Kitchen',
      '1 Open arch South into Entrance Room',
    ],
    structuralNotes: [
      'Enclosed on the east by a solid interior partition wall with a north-east doorway to Side Room.',
      'Attic ladder sits against the solid west partition wall south of the north-west Kitchen open doorway.',
      'Solid wall and doorway separating Dining from Lobby preserved as drawn.',
    ],
    revisionIds: [4, 5, 6],
    scheduleNote: SCHEDULE_NOTE,
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    drawingTag: '(Chimney) & (Gas stove)',
    roofType: 'unmarked',
    rects: [{ x: -10.0, z: -3.4, w: 6.3, d: 4.8 }],
    labelPos: [-7.9, -1.0],
    doorsCount: 1,
    windowsCount: 0,
    openingsSummary: [
      '1 Exterior door at North-West corner (swings outward West)',
      '1 Open passage (no door) on North wall into Store Room',
      '1 Open doorway at North-East corner into Dining Area (NW of Dining)',
    ],
    structuralNotes: [
      'Split into Chimney bay (west) and Gas Stove counter bay (east) by a partial interior partition.',
      'Gas stove counter backs against the solid Bedroom north wall.',
      'Connects to Dining Area via the north-west open doorway.',
    ],
    revisionIds: [3, 4],
  },
  {
    id: 'side-room',
    name: 'Side Room',
    drawingTag: '(Wooden ceiling)',
    roofType: 'wooden',
    rects: [{ x: -1.1, z: -3.4, w: 3.6, d: 4.8 }],
    labelPos: [0.7, -1.0],
    doorsCount: 4,
    windowsCount: 0,
    openingsSummary: [
      '1 Interior door on South wall to Entrance Room (east of centre, swings North)',
      '1 Interior door on North wall from WC Basin / Toilet threshold (swings South)',
      '1 Interior door at North-West corner from Dining Area (on solid partition wall)',
      '1 Interior door at North end of East wall connecting to Big Room (NW of Big Room)',
    ],
    structuralNotes: [
      'Wooden ceiling room enclosed on the west by a solid partition wall with a north-east Dining doorway.',
      'Direct doorway at the north end connects Side Room into the north-west corner of Big Room.',
    ],
    revisionIds: [2, 5],
  },
  {
    id: 'big-room',
    name: 'Big Room',
    drawingTag: '(Concrete roof)',
    roofType: 'concrete',
    rects: [{ x: 2.5, z: -3.4, w: 7.0, d: 9.4 }],
    labelPos: [6.0, 1.3],
    doorsCount: 4,
    windowsCount: 2,
    openingsSummary: [
      '1 Interior door North to Back Room (swings South into Big Room)',
      '1 Interior door North-West to Side Room (swings East into Big Room)',
      '1 Interior door West to Entrance Room (swings East into Big Room)',
      '1 Interior door East to Old Toilet / Store (swings West into Big Room)',
      '1 Wide 3-bay grilled maroon timber window on South front facade',
      '1 Tall 2-bay grilled maroon timber window on East side facade',
    ],
    structuralNotes: [
      'Largest primary hall, marked (Concrete roof) beneath the pitched clay-tile roof shell.',
      'South-East exterior corner carries the vertical dark charcoal-slate pilaster trim visible in the site photo.',
      'Wrapped along South and East exterior walls by the raised speckled granite plinth ledge.',
    ],
    revisionIds: [],
  },
  {
    id: 'back-room',
    name: 'Back Room',
    drawingTag: '(Joined to Big Room)',
    roofType: 'unmarked',
    rects: [{ x: 2.5, z: -6.0, w: 7.0, d: 2.6 }],
    labelPos: [6.0, -4.7],
    doorsCount: 1,
    windowsCount: 1,
    openingsSummary: [
      '1 Interior door centered on South wall to Big Room (swings South)',
      '1 Grilled timber window on North wall facing Narrow Veranda',
    ],
    structuralNotes: [
      'North-east rear room structurally joined to Big Room.',
      'Unhatched in Drawing A-01 legend; covered cleanly under the north hipped eave.',
    ],
    revisionIds: [],
  },
  {
    id: 'bedroom',
    name: 'Bedroom',
    drawingTag: '(Concrete roof)',
    roofType: 'concrete',
    rects: [{ x: -10.0, z: 1.4, w: 7.1, d: 4.6 }],
    labelPos: [-6.45, 3.7],
    doorsCount: 1,
    windowsCount: 2,
    openingsSummary: [
      '1 Interior door on East wall to Entrance Room (swings West into Bedroom)',
      '1 2-bay grilled maroon timber window on South front facade',
      '1 Grilled timber window on West exterior facade',
    ],
    structuralNotes: [
      'South-west corner bedroom marked (Concrete roof) in Drawing A-01.',
      'Visible on the left side of the site photo adjacent to the front V-shaped car shed.',
    ],
    revisionIds: [],
  },
  {
    id: 'store-room',
    name: 'Store Room',
    drawingTag: '(Asbestos sheet roof)',
    roofType: 'asbestos',
    rects: [{ x: -8.1, z: -6.0, w: 4.4, d: 2.6 }],
    labelPos: [-5.9, -4.7],
    doorsCount: 0,
    windowsCount: 1,
    openingsSummary: [
      '0 Doors — open passage on South wall to Kitchen (#3)',
      '1 Timber window on North wall facing Rear Veranda',
    ],
    structuralNotes: [
      'West wall is set in from the Kitchen west line.',
      'Relabelled as Asbestos sheet roof in Revision R3 item 8.',
    ],
    revisionIds: [3, 8],
  },
  {
    id: 'lobby',
    name: 'Lobby',
    drawingTag: '(Back door)',
    roofType: 'unmarked',
    rects: [{ x: -3.7, z: -6.0, w: 2.6, d: 2.6 }],
    labelPos: [-2.4, -4.7],
    doorsCount: 2,
    windowsCount: 0,
    openingsSummary: [
      '1 Exterior Back door on North wall swinging North-East onto Rear Veranda',
      '1 Interior door on South wall to Dining (swings South)',
    ],
    structuralNotes: [
      'Rear entry lobby with north-west corner floor drain/fixture.',
      'Dining-to-Lobby wall remains solid per Revision R3 schedule note.',
    ],
    revisionIds: [],
    scheduleNote: SCHEDULE_NOTE,
  },
  {
    id: 'toilet-small',
    name: 'Toilet (Small)',
    drawingTag: '(Small)',
    roofType: 'unmarked',
    rects: [{ x: -1.1, z: -6.0, w: 1.8, d: 2.6 }],
    labelPos: [-0.2, -4.7],
    doorsCount: 0,
    windowsCount: 0,
    openingsSummary: ['0 Direct hall doors — accessed internally via WC Basin threshold'],
    structuralNotes: ['Compact north cubicle sharing a partial partition with WC Basin.'],
    revisionIds: [7],
  },
  {
    id: 'wc-basin',
    name: 'WC Basin',
    drawingTag: 'WC BASIN',
    roofType: 'unmarked',
    rects: [{ x: 0.7, z: -6.0, w: 1.8, d: 2.6 }],
    labelPos: [1.6, -4.7],
    doorsCount: 1,
    windowsCount: 0,
    openingsSummary: ['1 Interior door on South wall swinging South into Side Room'],
    structuralNotes: ['WC basin relocated to the west side of the compartment per Revision R3 item 7.'],
    revisionIds: [7],
  },
  {
    id: 'old-toilet',
    name: 'Old Toilet (Store)',
    drawingTag: '(Store)',
    roofType: 'unmarked',
    rects: [{ x: 9.5, z: -3.4, w: 1.9, d: 2.2 }],
    labelPos: [10.45, -2.3],
    doorsCount: 1,
    windowsCount: 0,
    openingsSummary: ['1 Interior door on West wall connecting to Big Room (swings West)'],
    structuralNotes: [
      'Visible on the far right of the site photograph as a flat concrete-roofed annex with moss-weathered overhang, dual top-corner louver vents, lower dark slate plinth skirt, exterior tap pipe, and rooftop dish.',
    ],
    revisionIds: [],
  },
  {
    id: 'veranda-narrow',
    name: 'Rear Veranda',
    drawingTag: 'OPEN APRON',
    roofType: 'unmarked',
    rects: [{ x: -10.0, z: -7.1, w: 19.9, d: 1.1 }],
    labelPos: [-6.8, -6.55],
    doorsCount: 0,
    windowsCount: 0,
    openingsSummary: ['Open rear stone/plinth apron along North facade (rear metal-sheet shed removed)'],
    structuralNotes: ['Rear metal-sheet lean-to shed removed cleanly; protected only by the main clay-tile north eave.'],
    revisionIds: [],
  },
  {
    id: 'front-veranda',
    name: 'Front Veranda (Steps)',
    drawingTag: 'MAIN ENTRANCE · STEPS',
    roofType: 'unmarked',
    rects: [{ x: 0.5, z: 6.0, w: 1.7, d: 1.35 }],
    labelPos: [1.35, 6.7],
    doorsCount: 0,
    windowsCount: 0,
    openingsSummary: ['3-riser speckled black granite entry steps aligned with Main Entrance #1'],
    structuralNotes: [
      'Joined seamlessly with the wrap-around raised granite verandah plinth ledge visible in the photograph.',
    ],
    revisionIds: [1],
  },
  {
    id: 'store-outside',
    name: 'Store (Outside)',
    drawingTag: '(Outside)',
    roofType: 'unmarked',
    rects: [{ x: -5.5, z: -10.3, w: 2.0, d: 2.2 }],
    labelPos: [-4.5, -9.2],
    doorsCount: 0,
    windowsCount: 0,
    openingsSummary: ['Detached North outbuilding (west bay)'],
    structuralNotes: ['Modeled consistently with main house plaster and sloped sheet/tile cover.'],
    revisionIds: [],
  },
  {
    id: 'toilet-outside',
    name: 'Toilet (Outside)',
    drawingTag: '(Outside)',
    roofType: 'unmarked',
    rects: [{ x: -3.5, z: -10.3, w: 2.0, d: 2.2 }],
    labelPos: [-2.5, -9.2],
    doorsCount: 0,
    windowsCount: 0,
    openingsSummary: ['Detached North outbuilding (east bay)'],
    structuralNotes: ['Shares party wall with Store (Outside).'],
    revisionIds: [],
  },
];

export const DOORS: DoorSpec[] = [
  { id: 'd-main-entrance', x1: 0.9, z1: 6.0, x2: 1.8, z2: 6.0, hingeAt: 'start', swingDir: -1, isExterior: true, label: 'Main Entrance (#1)' },
  { id: 'd-side-entrance', x1: 0.9, z1: 1.4, x2: 1.8, z2: 1.4, hingeAt: 'end', swingDir: 1, label: 'Side Room / Entrance (#2)' },
  { id: 'd-bedroom', x1: -2.9, z1: 1.55, x2: -2.9, z2: 2.45, hingeAt: 'end', swingDir: -1, label: 'Bedroom Door' },
  { id: 'd-entrance-big', x1: 2.5, z1: 4.5, x2: 2.5, z2: 5.4, hingeAt: 'end', swingDir: 1, label: 'Entrance / Big Room' },
  { id: 'd-back-big', x1: 5.5, z1: -3.4, x2: 6.45, z2: -3.4, hingeAt: 'start', swingDir: 1, label: 'Back Room / Big Room' },
  { id: 'd-big-old-toilet', x1: 9.5, z1: -3.1, x2: 9.5, z2: -2.25, hingeAt: 'start', swingDir: 1, label: 'Big Room / Old Toilet' },
  { id: 'd-side-wc', x1: 0.75, z1: -3.4, x2: 1.5, z2: -3.4, hingeAt: 'start', swingDir: 1, label: 'WC Basin / Side Room' },
  { id: 'd-lobby-dining', x1: -2.75, z1: -3.4, x2: -1.9, z2: -3.4, hingeAt: 'start', swingDir: 1, label: 'Lobby / Dining' },
  { id: 'd-dining-side', x1: -1.1, z1: -3.25, x2: -1.1, z2: -2.35, hingeAt: 'start', swingDir: -1, label: 'Dining / Side Room (NE)' },
  { id: 'd-side-big', x1: 2.5, z1: -3.25, x2: 2.5, z2: -2.35, hingeAt: 'start', swingDir: -1, label: 'Side Room / Big Room (NW)' },
  { id: 'd-lobby-back', x1: -2.55, z1: -6.0, x2: -1.7, z2: -6.0, hingeAt: 'end', swingDir: 1, isExterior: true, label: 'Lobby Back Door' },
  { id: 'd-kitchen-ext', x1: -10.0, z1: -3.15, x2: -10.0, z2: -2.3, hingeAt: 'start', swingDir: 1, isExterior: true, label: 'Kitchen Exterior Door' },
];

export const WINDOWS: WindowSpec[] = [
  { id: 'w-store-n', x1: -6.7, z1: -6.0, x2: -5.5, z2: -6.0, bays: 2, sillY: 0.9, headY: 2.25, label: 'Store Room North' },
  { id: 'w-back-n', x1: 5.2, z1: -6.0, x2: 6.8, z2: -6.0, bays: 3, sillY: 0.9, headY: 2.25, label: 'Back Room North' },
  { id: 'w-bed-w', x1: -10.0, z1: 3.1, x2: -10.0, z2: 4.5, bays: 2, sillY: 0.9, headY: 2.25, label: 'Bedroom West' },
  { id: 'w-bed-s', x1: -8.0, z1: 6.0, x2: -6.3, z2: 6.0, bays: 2, sillY: 0.9, headY: 2.25, label: 'Bedroom South' },
  { id: 'w-ent-s', x1: -2.2, z1: 6.0, x2: -0.7, z2: 6.0, bays: 3, sillY: 0.9, headY: 2.25, label: 'Entrance South' },
  { id: 'w-big-s', x1: 5.3, z1: 6.0, x2: 6.9, z2: 6.0, bays: 3, sillY: 0.9, headY: 2.25, label: 'Big Room South' },
  { id: 'w-big-e', x1: 9.5, z1: 2.0, x2: 9.5, z2: 3.4, bays: 2, sillY: 0.9, headY: 2.25, label: 'Big Room East' },
];

export const CAMERA_PRESETS: CameraPresetConfig[] = [
  {
    id: 'photo-match',
    label: 'Photo Match View',
    shortLabel: 'Photo Match',
    category: 'exterior',
    // Eye-level perspective from South-East courtyard looking NW, framing front car shed + XUV 3XO & Old Toilet
    position: [17.2, 3.25, 16.2],
    target: [-0.8, 2.0, 2.1],
    fov: 45,
    recommendedRoofMode: 'full',
  },
  {
    id: 'isometric',
    label: 'Isometric Exterior',
    shortLabel: 'Isometric',
    category: 'exterior',
    position: [22.0, 17.5, 22.0],
    target: [0.2, 1.2, -0.5],
    fov: 32,
  },
  {
    id: 'top-plan',
    label: 'Top-Down Plan View',
    shortLabel: 'Top Plan',
    category: 'exterior',
    position: [0.2, 34.0, -0.4],
    target: [0.2, 0.2, -0.5],
    fov: 32,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-entrance',
    label: 'Entrance Room',
    shortLabel: 'Entrance',
    category: 'room',
    position: [3.2, 7.6, 10.6],
    target: [-0.2, 1.1, 3.7],
    fov: 38,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-dining',
    label: 'Dining Area',
    shortLabel: 'Dining',
    category: 'room',
    position: [1.5, 8.2, 4.8],
    target: [-2.4, 1.0, -1.2],
    fov: 38,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-kitchen',
    label: 'Kitchen',
    shortLabel: 'Kitchen',
    category: 'room',
    position: [-2.5, 8.6, 5.2],
    target: [-7.0, 1.0, -1.0],
    fov: 38,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-side',
    label: 'Side Room',
    shortLabel: 'Side Room',
    category: 'room',
    position: [5.4, 8.0, 5.2],
    target: [0.7, 1.0, -1.0],
    fov: 38,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-big',
    label: 'Big Room',
    shortLabel: 'Big Room',
    category: 'room',
    position: [13.2, 9.6, 9.4],
    target: [6.0, 1.1, 1.3],
    fov: 40,
    recommendedRoofMode: 'open',
  },
  {
    id: 'room-back',
    label: 'Back Room',
    shortLabel: 'Back Room',
    category: 'room',
    position: [11.5, 7.8, 1.2],
    target: [6.0, 1.0, -4.7],
    fov: 38,
    recommendedRoofMode: 'open',
  },
];

export const MODELING_ASSUMPTIONS: Array<{ area: string; note: string }> = [
  {
    area: 'Scale & Proportions',
    note: 'Drawing A-01 is marked Scale NTS (Not To Scale). Room widths, wall spans, and door/window intervals were derived proportionally from the plan grid and cross-checked visually against the front and east facades in the site photograph.',
  },
  {
    area: 'Roof Assembly Reconciliation',
    note: 'The site photograph shows a continuous hipped Mangalore clay-tile roof with a projecting front gable canopy (mukhappu) over the main house, a flat moss-weathered concrete slab over Old Toilet (Store), and a pitched V-shaped corrugated sheet car shed in the front-left courtyard (with no side or rear metal-sheet sheds). Drawing A-01 ceiling/roof labels (Concrete, Wooden, Asbestos Sheet) are preserved underneath as inspectable zone plates in Translucent and Open Plan modes.',
  },
  {
    area: 'Plinth & Verandah Ledge',
    note: 'Observed directly in the photograph: a two-tier masonry plinth (~0.58 m total height) painted dark charcoal-slate with a speckled black granite verandah top ledge wrapping the South and East walls of Entrance Room and Big Room, plus 3 matching granite steps at the Main Entrance.',
  },
  {
    area: 'Unseen West & North Elevations',
    note: 'The rear (North) and outer West facades are not visible in the front-east photograph. Their wall plaster, dark plinth skirt, and maroon-mahogany timber window frames are modeled consistently with the visible South/East Kerala architecture with no side or rear metal-sheet sheds.',
  },
  {
    area: 'Front V-Shaped Car Shed & Vehicle',
    note: 'An east-facing pitched V-shaped (gabled) corrugated sheet car shed with white scalloped gable bargeboard fascia sits in the front-left courtyard matching the reference photograph, sheltering a black Mahindra XUV 3XO compact SUV facing east.',
  },
  {
    area: 'Orientation & Solar Simulation',
    note: 'The front facade of the residence faces North (+Z), placing East at -X, South at -Z, and West at +X, marked by an in-scene courtyard compass rose. Solar elevation and azimuth track a realistic Kerala (~10.5° N) day arc from 05:30 AM dawn to 07:00 PM dusk.',
  },
];
