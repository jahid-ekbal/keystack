# KeyStack Vireo-Axon 3D & Theme-Aware UI Architecture

> Implemented Visual System: **Vireo Lime-Gold (#4) + Axon 3D Isometric Architecture (#1) + Solar Particle Globe (#5) + Avira Sky/Night Theme Toggle & Pointer Interaction**
> Verified Stack: Next.js 16.5 (`reactCompiler: true`, `typedRoutes: true`), React 19, Tailwind CSS v4, `@base-ui/react`, Motion, Three.js + React Three Fiber (`@react-three/fiber@^9`, `@react-three/drei@^10`), GSAP + ScrollTrigger, Lenis.

---

## 1. Custom SVG & WebGL Asset System (`public/assets/`)

Indexed in [manifest.json](file:///C:/Users/syntax/Documents/GitHub/keystack/public/assets/manifest.json) and tokenized in [design-tokens.json](file:///C:/Users/syntax/Documents/GitHub/keystack/public/assets/design-tokens.json):

- **Brand Identity (`public/assets/brand/`)**: `logo-mark.svg`, `logo-mark-light.svg`, `logo-wordmark.svg`, `badge-shield-3d.svg`, `badge-shield-3d-dark.svg`, `badge-shield-3d-light.svg`.
- **Theme Toggle Artworks (`public/assets/theme/`)**: `toggle-bg-light.svg` daytime azure sky and white clouds, `toggle-bg-dark.svg` deep starry night horizon, `toggle-sun.svg`, and `toggle-moon.svg`.
- **Favicons & PWA (`public/assets/favicon/` + `public/favicon.ico`)**: `favicon.ico`, `favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`.
- **Theme-Matched Cursors (`public/assets/cursors/`)**: Dark and light SVG + `.cur` pairs covering default arrow, interactive pointing hand, crosshair, and click ray states.
- **Game HUD & Preloader (`public/assets/hud/`)**: `loader-reticle-dark.svg`, `loader-reticle-light.svg`, `hud-corner-brackets.svg`, `hud-corner-brackets-light.svg`, `scan-ring.svg`, `scan-ring-light.svg`, `button-micro-grid.svg`, `button-tactical-spinner.svg`, `button-tactical-spinner-light.svg`.
- **SVG Hero Fallbacks & Auth Vault Backdrops (`public/assets/images/`)**: Heavy raster PNG/WebP backdrops were replaced with dual lightweight vector pairs (`hero-globe-poster-dark.svg`, `hero-globe-poster-light.svg`, `auth-vault-backdrop-dark.svg`, `auth-vault-backdrop-light.svg`), keeping `og-image.png` for OpenGraph compatibility.
- **GLSL Shaders (`public/assets/shaders/`)**: `bootLoaderRing.{vert,frag}.glsl` and `solarGlobe.{vert,frag}.glsl`.

---

## 2. Implemented Features & Global Components

1. **Global Pill Theme Toggle ([ThemeToggle.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/ThemeToggle.tsx))**:
   - Standalone component under `src/components/`, re-exported cleanly via [ThemeToggleButton.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/Layout/ThemeToggleButton.tsx) for `PublicHeader` and `DashboardTopbar`.
   - Uses sky clouds SVG in light mode and night stars SVG in dark mode with animated Sun to Moon `translate-x-[120%]`, `scale`, and `rotate` transitions.
2. **Custom Mouse Cursor, Hover Hand & Click Ray Effect ([TacticalCursor.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/ui/TacticalCursor.tsx))**:
   - Direct 1:1 `translate3d` pointer tracking on `(hover: hover) and (pointer: fine)` devices while toggling `html.custom-cursor-active` cursor suppression.
   - Switches cleanly across default crisp outlined arrow, interactive pointing hand (`a`, `button`, `[role="button"]`, `[data-cursor="lock"]`), and `mousedown` click arrow with four radiating click rays plus an expanding tactical ring ripple.
3. **Full Light & Dark 3D Scene Adaptation**:
   - [useHydrated.ts](file:///C:/Users/syntax/Documents/GitHub/keystack/src/hooks/useHydrated.ts) prevents React SSR/client theme hydration mismatches across client WebGL and SVG components.
   - [SolarGlobeCanvas.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/three/SolarGlobeCanvas.tsx) switches dynamically between obsidian/lime-amber additive particles in dark mode and a radial Fresnel-feathered alabaster interior sphere with forest-olive and amber particles under `NormalBlending` in light mode.
   - [AxonTopologyStage.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/three/AxonTopologyStage.tsx) renders theme-matched isometric plates, grid lines, conduits, progress rings, and spark bars.
   - [ThemedVaultBackdrop.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/shared/ThemedVaultBackdrop.tsx) switches SVG hex vault backdrops dynamically on `/login`, `/register`, and `/u/[uid]`.
   - [CipherBootLoader.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/ui/CipherBootLoader.tsx) executes an initial WebGL shader boot sequence with StrictMode-safe `sessionStorage` completion gating and light/dark reticle detection.
4. **Console Shells & Responsive Navigation**:
   - Desktop keeps the full-height left sidebar (`DashboardSidebar`) alongside Vireo radial glow KPI stat cards (`VireoStatCard`), timeframe pill Recharts area charts (`ActivityChart`), and segmented allocation donut rings (`LicenseDonutRing`).
   - Mobile `< 768px` docks a 5-slot floating navbar ([MobileBottomNav.tsx](file:///C:/Users/syntax/Documents/GitHub/keystack/src/components/Layout/MobileBottomNav.tsx)) with an elevated circular primary action trigger.
