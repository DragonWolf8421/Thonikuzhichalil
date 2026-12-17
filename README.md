# Old Kerala Residence — 3D Architectural Viewer (Drawing A-01 · Rev R3)

Interactive client-side 3D architectural web viewer of an existing old Kerala residential house, grounded in **Ground Floor Plan Drawing A-01 (Revision R3)** and exterior site photography.

## Features

- **Authentic Kerala House Exterior & Floor Plan:** Hipped Mangalore clay-tile roof (`odum`) with weathered patina, carved front entrance gable canopy (`mukhappu`), exposed timber rafters, two-tier dark slate & speckled black granite verandah plinth, maroon-mahogany grilled windows, side carport lean-to, and flat concrete-roofed annex (`Old Toilet / Store`).
- **Camera Presets & Touch Navigation:** Smooth desktop mouse & mobile touch OrbitControls with **Photo Match View**, **Isometric Exterior**, **Top-Down Plan View**, and **Room Focus Views** (`Entrance Room`, `Dining Area`, `Kitchen`, `Side Room`, `Big Room`, `Back Room`).
- **Roof Modes:** Toggle between **Full Roof**, **Cutaway** (translucent roof revealing Drawing A-01 roof zones), and **Open Plan** (interior layout, door swings, fixtures, and Revision R3 markers).
- **Atmosphere Presets & Real-Time Look Tuning:** Switch between **Kerala Daylight**, **Golden Hour**, and **Dusk** (with warm interior window/door glow), and fine-tune Wall Plaster Tone, Roof Weathering, Timber Darkness, and Sunlight Intensity.
- **Client-Side Side-by-Side Photo Compare:** Load a local photo via browser `FileReader` (no backend or upload) alongside the 3D view for visual verification.

## Project Structure

```text
src/
├── components/
│   ├── ControlDrawer.tsx      # Look tuning, FileReader photo compare, Plan & Revision notes
│   └── KeralaHouseCanvas.tsx  # Three.js WebGL lifecycle, lighting, OrbitControls, raycasting
├── data/
│   └── floorPlan.ts           # Drawing A-01 Rev R3 rooms, openings, camera presets, assumptions
├── scene/
│   ├── buildHouseScene.ts     # Procedural 3D architecture, roofs, plinth, windows, fixtures
│   └── textures.ts            # Procedural HTML Canvas diffuse, bump, and roughness textures
├── App.tsx                    # Responsive architectural HUD, split compare view, ErrorBoundary
└── index.css                  # Tailwind CSS and typography configuration
```

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run build
```

Static output is generated in `dist/` with zero backend dependencies or API keys required.

## Deploy from GitHub to Vercel

1. Push this repository to a GitHub repository.
2. Go to [Vercel](https://vercel.com), click **Add New Project**, and import your GitHub repository.
3. Keep the auto-detected **Vite** settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. Once live, open the generated `https://...vercel.app` link on desktop or mobile.
