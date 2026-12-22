<div align="center">
  <img src="public/logo.svg" alt="Rubik's Cube Group Actions Explorer Logo" width="88" height="88" />
  <h1>Rubik's Cube &amp; Group Theory Explorer</h1>
  <p>
    An interactive 3D WebGL Rubik's Cube simulator, step-by-step beginner academy, webcam state scanner, and finite group theory laboratory built with <strong>Angular 22</strong>, <strong>Three.js</strong>, <strong>KaTeX</strong>, and <strong>Pure CSS</strong>.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Angular-22-dd0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/Three.js-WebGL-000000?logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/KaTeX-Math-329894" alt="KaTeX" />
    <img src="https://img.shields.io/badge/Tests-Vitest%20146%2F146-6e9f18?logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/Languages-EN%20%7C%20BG-2563eb" alt="Bilingual EN / BG" />
  </p>
</div>

---

## ✨ Visual Tour

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home Hero with Live Cube Solve Animation" width="100%" />
</p>

| Interactive Beginner Tutorial (`/tutorial`) | Group Theory & 3D Cycle Vectors (`/math`) |
| :---: | :---: |
| <img src="docs/screenshots/tutorial.png" alt="8-Step Interactive Tutorial Accordion" width="100%" /> | <img src="docs/screenshots/math-cycles.png" alt="Disjoint Cycle Decomposition with 3D Vectors" width="100%" /> |
| **Custom Cube Painter & Webcam Scanner (`/custom`)** | **12-Coset Orbit Validator (`/validator`)** |
| <img src="docs/screenshots/custom-cube.png" alt="Custom Cube Painter and Webcam Scanner" width="100%" /> | <img src="docs/screenshots/validator.png" alt="12-Coset Quotient and Invariant Validator" width="100%" /> |

<details>
  <summary><strong>Preview: Cube Grip &amp; 24-Move Hover Animation Catalog (Home)</strong></summary>
  <br />
  <img src="docs/screenshots/moves-guide.png" alt="Grip Guide and Interactive 24-Move Catalog" width="100%" />
</details>

---

## 🧩 Modules & Core Features

### 1. Visual Academy & Move Reference (`/`)
- **Full-Viewport Hero (`HomeComponent`)**: Animated live cube-solve SVG centerpiece with quick entry points into lessons and custom cube scanning.
- **Grip & Orientation Guide (`CubeMovesGuideComponent`)**: Standard hand placement rules (`U = Yellow`, `D = White`, `F = Green`) and clockwise/prime mental model.
- **24-Move Interactive Catalog**: Filterable grid (`All`, `Main 90°`, `Double 180°`, `Middle Slices`) with live hover-triggered isometric turn animations without mutating workspace cube state.

### 2. Interactive 8-Step Tutorial & Stage Solver (`/tutorial`)
- **Accordion Curriculum (`CubeTutorialComponent`)**: Collapsible 8-stage beginner's method (*Daisy → White Cross → First Layer Corners → Second Layer Edges → Yellow Cross → Yellow Face → Position Yellow Corners → Orient Yellow Corners & Solve*) with enlarged goal previews (`CubeStepVisualComponent`).
- **Front-Face Remapping (`F / R / B / L`)**: Dynamically rotates case algorithms, camera orientation, and visual diagrams around the `U` axis to match whichever side the user chooses as Front.
- **Step Playback & Guided Practice**: Move-by-move playback (`0.5x`, `1x`, `1.5x`) and interactive practice verification without overwriting your current 3D cube when browsing lessons.
- **Live 8-Stage Solver Breakdown**: Offloads multi-stage solving of the user's current cube state to a dedicated Web Worker (`cube-solver.worker.ts`) and lets you jump straight to the next incomplete stage.

### 3. Custom Cube Studio & Webcam Scanner (`/custom`)
- **3D & 2D Synchronized Painting (`CustomCubeComponent`)**: Paint stickers directly on the 3D WebGL cube or the 2D net with a color brush (`U, D, F, B, L, R`) or reset/clear helpers.
- **6-Face Webcam Scanner (`WebcamScannerComponent`)**: Captures all 6 faces via live camera feed (plus built-in **Demo Scan** simulation) with adaptive RGB/color calibration to separate Yellow vs. White and White vs. Blue, plus single-sticker post-scan correction.
- **Live Solvability Guard**: Real-time sticker count check (`9/9` per face) and invariant validation right beside the scanner.

### 4. Finite Group Theory Laboratory (`/math`)
Interactive exploration of the Rubik's Cube group $\mathcal{G}$ ($|\mathcal{G}| = 43,252,003,274,489,856,000 \approx 4.33 \times 10^{19}$) rendered with **KaTeX**:
- **Orbit Explorer ($\operatorname{Orb}_H(x)$)**: Inspect corner ($\mathcal{C}$) and edge ($\mathcal{E}$) orbits under customizable subgroups $H \le \mathcal{G}$.
- **Stabilizer Inspector ($\operatorname{Stab}_G(x)$)**: Checks generator stability and verifies the Orbit-Stabilizer theorem $[\mathcal{G} : \operatorname{Stab}_G(x)] = |\operatorname{Orb}_G(x)|$.
- **Disjoint Cycle Decomposition + 3D Vectors**: Computes corner permutation $\sigma \in S_8$, edge permutation $\tau \in S_{12}$, parity $\operatorname{sgn}(\sigma)$, element order $\operatorname{ord}(g) = \operatorname{lcm}(\text{cycle lengths})$, and draws animated curved 3D arrows directly on the WebGL cube (with `All`, `Corners only`, and `Edges only` filters).
- **Commutator & Conjugation Lab**: Step-by-step playback and token breakdown of commutators $[A, B] = A B A^{-1} B^{-1}$ and conjugates $A B A^{-1}$.
- **Element Order Stepper**: Repeatedly applies $g \mapsto g^2 \mapsto \dots \mapsto g^{\operatorname{ord}(g)} = e$ to watch permutation cycles return to identity.
- **Subgroup & Canonical Pattern Explorer**: Built-in canonical configurations (*Superflip*, *Checkerboard*, *Cube in a Cube*, *Pons Asinorum*, $\langle R, U \rangle$ 2-gen, Slice, and Square subgroups).

### 5. 12-Coset Orbit Validator (`/validator`)
- **Three Fundamental Invariants (`OrbitValidatorComponent`)**:
  1. Corner orientation sum: $\sum_{i=0}^{7} v_i \equiv 0 \pmod{3}$
  2. Edge flip sum: $\sum_{j=0}^{11} w_j \equiv 0 \pmod{2}$
  3. Permutation parity lock: $\operatorname{sgn}(\sigma) = \operatorname{sgn}(\tau)$
- **Physical Tampering Simulator & Quotient Map**: Simulate mechanical corner twists, edge flips, and 2-piece parity swaps, inspect any of the $3 \times 2 \times 2 = 12$ cosets ($[M : G] = 12$, representing the 12 $G$-orbits of physical piece assemblies $M$), and repair illegal states back into legal Coset #0 (`|G|`) cleanly.

### 6. Workspace Quality-of-Life Features
- **WebGL 3D + 2D Sync (`CubeRenderer.ts` + `Cube2DComponent`)**: Runs the Three.js render loop outside Angular change detection (`runOutsideAngular()`), synced to `CubeStateService` Signals with full mouse/touch layer turns, undo/redo, scramble, and `R / U / F / L / D / B / M / E / S` generator buttons.
- **Bilingual EN / BG (`LanguageService`)**: Instant English / Bulgarian UI switching with lazy-loaded Bulgarian translation chunk (`src/app/i18n/bg.ts`) and `localStorage` persistence (`rubik_app_lang`).
- **Deferred Modals & URL State Sharing**: `@defer`-loaded modals for solving (`SolveModalComponent`), compact URL state sharing (`ShareService` + `CubeCodec`), keyboard shortcuts (`ShortcutsModalComponent`, `?`), and animation speed / Web Audio feedback settings (`SettingsModalComponent` + `SoundService`).

---

## 🛠️ Tech Stack & Architecture

- **Framework**: Angular `22.1` (Standalone Components, Signals, `@defer`, lazy-loaded routes & translation chunks)
- **3D Graphics**: Three.js `0.187` (custom sticker raycasting, quaternions, 3D cycle highlight curves)
- **Background Compute**: Dedicated Web Worker (`tsconfig.worker.json` + `cube-solver.worker.ts`)
- **Math Rendering**: KaTeX `0.19`
- **Styling**: Pure CSS (`src/styles.css` + scoped component CSS, zero Tailwind/PostCSS)
- **Testing & Quality**: Vitest `4.0` + jsdom, ESLint (`angular-eslint` + `typescript-eslint`), Prettier

```text
src/app/
├── 3d/                        # Three.js WebGL cube scene, raycasting & 3D cycle arrows
├── components/
│   ├── cube/                  # 3D viewport, 2D net, move controls & algebra HUD
│   ├── cube-tutorial/         # 8-step interactive beginner academy & stage solver
│   ├── custom-cube/           # 2D/3D sticker brush studio + 6-face webcam scanner
│   ├── home/                  # Hero landing view & overview metrics
│   ├── layout/                # Sticky header, compact/full footer & modal panel host
│   ├── math-concepts/         # Orbit, Stabilizer, Cycles, Commutator, Order & Subgroups
│   ├── orbit-validator/       # 3 fundamental invariants & 12-coset quotient explorer
│   └── shared/                # SVG cube visuals, KaTeX wrapper, solve/share/settings modals
├── i18n/                      # Typed translations (EN + lazy-loaded BG)
├── math/                      # Group algebra, permutation cycles, codec & Web Worker solver
├── services/                  # Cube state store, solver worker, share codec, sound & shortcuts
└── types/                     # Strict cube, permutation, move & tutorial type definitions
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `22.x` (matching CI) and **npm**

### Install & Run Locally

```bash
# Install dependencies
npm ci

# Start local dev server at http://localhost:4200/
npm start
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm start` | Starts Angular dev server (`ng serve` on `http://localhost:4200/`) |
| `npm run build` | Builds optimized production bundle into `dist/rubik-angular/browser` |
| `npm run test:ci` | Runs all 23 Vitest test suites (146 unit tests) once without watch |
| `npm test` | Runs Vitest in interactive watch mode |
| `npm run lint` | Lints TypeScript and Angular templates with ESLint |
| `npm run format` | Formats all `.ts`, `.html`, `.css` files under `src/` with Prettier |
| `npm run format:check` | Verifies Prettier formatting without modifying files |
| `npm run typecheck` | Type-checks `tsconfig.app.json`, `tsconfig.spec.json`, and `tsconfig.worker.json` |

---

## 🔄 CI / CD Pipelines

Automated workflows live in `.github/workflows/` and target Firebase Hosting project `solve-rubik` (configured via [`.firebaserc`](.firebaserc) and [`firebase.json`](firebase.json) with SPA rewrites and immutable asset caching):

| Workflow | Trigger | Actions |
| :--- | :--- | :--- |
| **[CI (Test & Build)](.github/workflows/ci.yml)** | `push` / `pull_request` on `main`, `master` | `npm ci` → `lint` → `format:check` → `typecheck` → `test:ci` → `build` → artifact verification & upload |
| **[CD (Deploy to Production)](.github/workflows/deploy.yml)** | `push` on `main`, `master`, `workflow_dispatch` | Runs full CI gates + production build, then deploys to **Firebase Hosting (`live`)** when secret is configured |
| **[PR Preview](.github/workflows/firebase-preview.yml)** | `pull_request` on `main`, `master` | Runs full CI gates + production build and deploys an isolated **Firebase Hosting Preview Channel** |

### Firebase Secret Setup (GitHub Actions)
1. Generate a Service Account JSON key for Firebase project `solve-rubik` (with **Firebase Hosting Admin** permissions).
2. In your GitHub repository go to **Settings → Secrets and variables → Actions → New repository secret**.
3. Create secret **`FIREBASE_SERVICE_ACCOUNT_SOLVE_RUBIK`** and paste the JSON key contents.
