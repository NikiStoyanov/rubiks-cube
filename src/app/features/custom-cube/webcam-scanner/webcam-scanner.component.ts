import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { SoundService } from '../../../core/services/sound.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';
import { type FaceName } from '../../../core/models/cube.models';

export interface ScanFaceStep {
  readonly face: FaceName;
  readonly colorHex: string;
}

const SCAN_ORDER: readonly ScanFaceStep[] = [
  { face: 'F', colorHex: FACE_COLORS.F },
  { face: 'R', colorHex: FACE_COLORS.R },
  { face: 'B', colorHex: FACE_COLORS.B },
  { face: 'L', colorHex: FACE_COLORS.L },
  { face: 'U', colorHex: FACE_COLORS.U },
  { face: 'D', colorHex: FACE_COLORS.D },
];

const CYCLE_FACES: readonly FaceName[] = ['U', 'D', 'F', 'B', 'L', 'R'];

@Component({
  selector: 'app-webcam-scanner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './webcam-scanner.component.html',
  styleUrl: './webcam-scanner.component.css',
  host: {
    '(window:keydown.space)': 'onSpaceKey($event)',
  },
})
export class WebcamScannerComponent implements OnInit {
  private readonly cubeStateService = inject(CubeStateService);
  private readonly languageService = inject(LanguageService);
  private readonly soundService = inject(SoundService);
  private readonly destroyRef = inject(DestroyRef);

  readonly switchToNetMode = output<void>();

  readonly videoElement = viewChild<ElementRef<HTMLVideoElement>>('videoEl');
  readonly canvasElement = viewChild<ElementRef<HTMLCanvasElement>>('sampleCanvas');

  readonly t = this.languageService.t;
  readonly scanSteps = SCAN_ORDER;
  readonly faceColors = FACE_COLORS;
  readonly customNet = this.cubeStateService.customNet;

  readonly isCameraActive = signal<boolean>(false);
  readonly isMirrored = signal<boolean>(false);
  readonly facingMode = signal<'environment' | 'user'>('environment');
  readonly cameraError = signal<string | null>(null);

  readonly currentStepIndex = signal<number>(0);
  readonly currentStep = computed<ScanFaceStep>(() => this.scanSteps[this.currentStepIndex()]);
  readonly currentFace = computed<FaceName>(() => this.currentStep().face);

  readonly scannedFaces = signal<Record<FaceName, boolean>>({
    F: false,
    R: false,
    B: false,
    L: false,
    U: false,
    D: false,
  });

  readonly scannedCount = computed<number>(() => {
    const map = this.scannedFaces();
    return Object.values(map).filter(Boolean).length;
  });

  readonly allFacesScanned = computed<boolean>(() => this.scannedCount() === 6);

  readonly detectedGrid = signal<FaceName[][]>([
    ['F', 'F', 'F'],
    ['F', 'F', 'F'],
    ['F', 'F', 'F'],
  ]);

  readonly centerDetectedFace = computed<FaceName>(() => this.detectedGrid()[1][1]);
  readonly isCenterMatching = computed<boolean>(
    () => this.centerDetectedFace() === this.currentFace(),
  );

  readonly activeCorrectionFace = signal<FaceName | null>(null);
  readonly lastCenterRgb = signal<{ r: number; g: number; b: number }>({ r: 245, g: 245, b: 245 });
  readonly calibratedLab = signal<Partial<Record<FaceName, { l: number; a: number; b: number }>>>(
    {},
  );
  readonly hasCalibration = computed<boolean>(() => Object.keys(this.calibratedLab()).length > 0);

  readonly holdInstruction = computed<string>(
    () => this.t().camHoldInstructions[this.currentFace()],
  );

  private mediaStream: MediaStream | null = null;
  private scanTimer: ReturnType<typeof setInterval> | null = null;
  private playTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopCamera();
    });
  }

  getFaceScanLabel(face: FaceName): string {
    return this.t().faces[face].scanLabel;
  }

  getPreviewCellAriaLabel(r: number, c: number): string {
    const tr = this.t();
    if (r === 1 && c === 1) {
      return this.languageService.format(tr.aria.lockedCenterTemplate, {
        face: this.currentFace(),
      });
    }
    return this.languageService.format(tr.aria.previewCellTemplate, {
      row: r + 1,
      col: c + 1,
      color: tr.faces[this.detectedGrid()[r][c]].colorName,
    });
  }

  async startCamera(): Promise<void> {
    this.cameraError.set(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.cameraError.set(this.t().camErrorPermission);
      return;
    }

    this.stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: this.facingMode() },
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      this.mediaStream = stream;
      this.isCameraActive.set(true);

      this.playTimer = setTimeout(() => {
        this.playTimer = null;
        const video = this.videoElement()?.nativeElement;
        if (video) {
          video.srcObject = stream;
          void Promise.resolve(video.play()).catch(() => {
            // Ignore autoplay interruption
          });
        }
      }, 30);

      this.resumeLiveSampling();
    } catch {
      this.cameraError.set(this.t().camErrorPermission);
      this.isCameraActive.set(false);
    }
  }

  stopCamera(): void {
    this.pauseLiveSampling();
    if (this.playTimer !== null) {
      clearTimeout(this.playTimer);
      this.playTimer = null;
    }
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }
    const video = this.videoElement()?.nativeElement;
    if (video) {
      video.srcObject = null;
    }
    this.isCameraActive.set(false);
  }

  ngOnInit(): void {
    const sub = this.cubeStateService.netSync$.subscribe((net) => {
      const face = this.currentFace();
      if (!this.isCameraActive() && (this.scannedFaces()[face] || this.allFacesScanned())) {
        const grid: FaceName[][] = net[face].map((row) =>
          row.map((cell) => this.hexToFaceName(cell.color, face)),
        );
        grid[1][1] = face;
        this.detectedGrid.set(grid);
      }
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  private pauseLiveSampling(): void {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
  }

  private resumeLiveSampling(): void {
    if (this.isCameraActive() && !this.scanTimer) {
      this.scanTimer = setInterval(() => {
        this.sampleVideoFrame();
      }, 140);
    }
  }

  toggleMirror(): void {
    this.isMirrored.update((v) => !v);
  }

  async switchCameraFacing(): Promise<void> {
    this.facingMode.update((mode) => (mode === 'environment' ? 'user' : 'environment'));
    if (this.isCameraActive()) {
      await this.startCamera();
    }
  }

  selectStep(index: number): void {
    this.currentStepIndex.set(index);
    const face = this.scanSteps[index].face;
    const currentNetFace = this.customNet()[face];
    const grid: FaceName[][] = [
      ['F', 'F', 'F'],
      ['F', face, 'F'],
      ['F', 'F', 'F'],
    ];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r][c] = this.hexToFaceName(currentNetFace[r][c].color, face);
      }
    }
    grid[1][1] = face;
    this.detectedGrid.set(grid);

    if (this.isCameraActive()) {
      if (this.scannedFaces()[face]) {
        this.pauseLiveSampling();
      } else {
        this.resumeLiveSampling();
      }
    }
  }

  cyclePreviewCell(r: number, c: number): void {
    if (r === 1 && c === 1) return;

    const face = this.currentFace();
    const override = this.activeCorrectionFace();
    const current = this.detectedGrid()[r][c];
    const nextFace =
      override || CYCLE_FACES[(CYCLE_FACES.indexOf(current) + 1) % CYCLE_FACES.length];

    this.detectedGrid.update((grid) => {
      const copy = grid.map((row) => [...row]);
      copy[r][c] = nextFace;
      return copy;
    });

    if (this.isCameraActive()) {
      this.pauseLiveSampling();
    }

    if (this.scannedFaces()[face] || this.allFacesScanned()) {
      this.cubeStateService.paintSticker(face, r, c, FACE_COLORS[nextFace]);
    }
  }

  selectCorrectionBrush(face: FaceName | null): void {
    this.activeCorrectionFace.update((curr) => (curr === face ? null : face));
  }

  calibrateCurrentCenter(): void {
    const face = this.currentFace();
    const rgb = this.lastCenterRgb();
    const lab = this.rgbToLab(rgb.r, rgb.g, rgb.b);
    this.calibratedLab.update((prev) => ({
      ...prev,
      [face]: lab,
    }));
    this.sampleVideoFrame();
  }

  resetCalibration(): void {
    this.calibratedLab.set({});
    this.sampleVideoFrame();
  }

  captureCurrentFace(): void {
    const face = this.currentFace();
    const grid = this.detectedGrid();

    const hexColors: string[][] = grid.map((row, r) =>
      row.map((cellFace, c) => (r === 1 && c === 1 ? FACE_COLORS[face] : FACE_COLORS[cellFace])),
    );

    this.cubeStateService.setFaceStickers(face, hexColors);
    this.soundService.playTurnSound(false);

    this.scannedFaces.update((prev) => ({
      ...prev,
      [face]: true,
    }));

    const updatedMap = this.scannedFaces();
    let hasUnscannedFace = false;
    for (let offset = 1; offset <= 6; offset++) {
      const nextIdx = (this.currentStepIndex() + offset) % 6;
      const candidateFace = this.scanSteps[nextIdx].face;
      if (!updatedMap[candidateFace]) {
        hasUnscannedFace = true;
        if (this.isCameraActive()) {
          this.currentStepIndex.set(nextIdx);
          this.detectedGrid.update((g) => {
            const copy = g.map((row) => [...row]);
            copy[1][1] = candidateFace;
            return copy;
          });
          this.resumeLiveSampling();
        } else {
          this.selectStep(nextIdx);
        }
        break;
      }
    }

    if (!hasUnscannedFace && this.isCameraActive()) {
      this.stopCamera();
    }
  }

  onSpaceKey(event: Event): void {
    if (!this.isCameraActive()) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON')
    ) {
      return;
    }
    event.preventDefault();
    this.captureCurrentFace();
  }

  private sampleVideoFrame(): void {
    const video = this.videoElement()?.nativeElement;
    const canvas = this.canvasElement()?.nativeElement;
    if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) {
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const width = 240;
    const height = 240;
    canvas.width = width;
    canvas.height = height;

    const minDim = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minDim) / 2;
    const sy = (video.videoHeight - minDim) / 2;

    ctx.save();
    if (this.isMirrored()) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, minDim, minDim, 0, 0, width, height);
    ctx.restore();

    const gridStart = Math.round(width * 0.17);
    const gridSize = Math.round(width * 0.66);
    const cellSize = gridSize / 3;

    const newGrid: FaceName[][] = [
      ['U', 'U', 'U'],
      ['U', 'U', 'U'],
      ['U', 'U', 'U'],
    ];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const centerX = Math.round(gridStart + (c + 0.5) * cellSize);
        const centerY = Math.round(gridStart + (r + 0.5) * cellSize);
        const rgb = this.samplePatchAverageRGB(ctx, centerX, centerY, 9);
        if (r === 1 && c === 1) {
          this.lastCenterRgb.set(rgb);
        }
        newGrid[r][c] = this.classifyRubikColor(rgb.r, rgb.g, rgb.b);
      }
    }

    this.detectedGrid.set(newGrid);
  }

  private samplePatchAverageRGB(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfSize: number,
  ): { r: number; g: number; b: number } {
    const size = halfSize * 2;
    const imgData = ctx.getImageData(cx - halfSize, cy - halfSize, size, size).data;

    let allR = 0;
    let allG = 0;
    let allB = 0;
    let allCount = 0;

    let chromR = 0;
    let chromG = 0;
    let chromB = 0;
    let chromCount = 0;

    for (let i = 0; i < imgData.length; i += 4) {
      const r = imgData[i];
      const g = imgData[i + 1];
      const b = imgData[i + 2];

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);

      if (max < 32) continue;

      allR += r;
      allG += g;
      allB += b;
      allCount++;

      const isSpecularGlare = min > 236 && max - min < 16;
      const sat = max === 0 ? 0 : (max - min) / max;
      if (!isSpecularGlare && sat >= 0.22 && max - min >= 28) {
        chromR += r;
        chromG += g;
        chromB += b;
        chromCount++;
      }
    }

    if (allCount === 0) {
      return { r: 210, g: 210, b: 210 };
    }

    if (chromCount >= allCount * 0.3) {
      return {
        r: chromR / chromCount,
        g: chromG / chromCount,
        b: chromB / chromCount,
      };
    }

    return {
      r: allR / allCount,
      g: allG / allCount,
      b: allB / allCount,
    };
  }

  classifyRubikColor(r: number, g: number, b: number): FaceName {
    const lab = this.rgbToLab(r, g, b);
    const chroma = Math.hypot(lab.a, lab.b);

    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;

    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;

    const v = max;
    const s = max === 0 ? 0 : delta / max;

    let h = 0;
    if (delta !== 0) {
      if (max === rn) {
        h = 60 * (((gn - bn) / delta) % 6);
      } else if (max === gn) {
        h = 60 * ((bn - rn) / delta + 2);
      } else {
        h = 60 * ((rn - gn) / delta + 4);
      }
      if (h < 0) h += 360;
    }

    const calibrated = this.calibratedLab();
    const calibratedEntries = Object.entries(calibrated) as [
      FaceName,
      { l: number; a: number; b: number },
    ][];
    if (calibratedEntries.length > 0) {
      let nearestCalFace: FaceName | null = null;
      let nearestCalDist = Infinity;
      let nearestCalLab: { l: number; a: number; b: number } | null = null;
      for (const [cFace, cLab] of calibratedEntries) {
        const dL = (lab.l - cLab.l) * 0.85;
        const dA = lab.a - cLab.a;
        const dB = lab.b - cLab.b;
        const dist = Math.hypot(dL, dA, dB);
        if (dist < nearestCalDist) {
          nearestCalDist = dist;
          nearestCalFace = cFace;
          nearestCalLab = cLab;
        }
      }
      const calChroma = nearestCalLab ? Math.hypot(nearestCalLab.a, nearestCalLab.b) : 0;
      const isLikelyUncalibratedCoolWhite =
        nearestCalFace === 'B' &&
        !calibrated['D'] &&
        s < 0.35 &&
        lab.l > 52 &&
        chroma < 25 &&
        calChroma > chroma + 8 &&
        b >= r &&
        r >= b * 0.62;
      if (nearestCalFace && nearestCalDist < 17 && !isLikelyUncalibratedCoolWhite) {
        return nearestCalFace;
      }
    }

    const rgDiff = r - g;
    const gbDiff = g - b;
    const isYellowHueBand = h >= 38 && h < 88 && g >= r * 0.68 && r >= g * 0.64;

    const hasSharpYellowBlueDrop =
      isYellowHueBand &&
      s >= 0.14 &&
      v > 0.5 &&
      lab.b >= 16 &&
      gbDiff >= 25 &&
      gbDiff >= 2.1 * Math.max(4, rgDiff);

    if (hasSharpYellowBlueDrop || (isYellowHueBand && s >= 0.28 && lab.b >= 24)) {
      return 'U';
    }

    const isWarmIndoorWhite =
      s < 0.32 &&
      v > 0.45 &&
      b > 130 &&
      rgDiff > 0 &&
      gbDiff < 2.1 * Math.max(6, rgDiff) &&
      lab.b < 26;

    const isCoolWhite =
      s < 0.35 &&
      v > 0.34 &&
      lab.l > 36 &&
      b >= r &&
      b >= g * 0.92 &&
      r >= b * 0.62 &&
      b - r < 76 &&
      lab.b <= 4 &&
      lab.b > -27 &&
      Math.abs(lab.a) < 16;

    if ((s < 0.16 && v > 0.28) || (chroma < 16 && lab.l > 55) || isWarmIndoorWhite || isCoolWhite) {
      return 'D';
    }

    if (s >= 0.18) {
      if (h >= 340 || h < 13) return 'R';
      if (h >= 13 && h < 42) {
        if (gn / Math.max(0.01, rn) < 0.31 && h < 19) return 'R';
        if (s < 0.34 && gn / Math.max(0.01, rn) >= 0.8) return 'D';
        return 'L';
      }
      if (h >= 42 && h < 86) return 'U';
      if (h >= 86 && h < 172) return 'F';
      if (h >= 172 && h < 272) return 'B';
    }

    const canonicalRgb: { face: FaceName; r: number; g: number; b: number }[] = [
      { face: 'U', r: 235, g: 205, b: 20 },
      { face: 'D', r: 242, g: 242, b: 242 },
      { face: 'F', r: 34, g: 197, b: 94 },
      { face: 'B', r: 59, g: 130, b: 246 },
      { face: 'L', r: 249, g: 115, b: 22 },
      { face: 'R', r: 220, g: 38, b: 38 },
    ];

    let bestFace: FaceName = 'U';
    let bestDist = Infinity;
    for (const ref of canonicalRgb) {
      const refLab = calibrated[ref.face] ?? this.rgbToLab(ref.r, ref.g, ref.b);
      const dL = (lab.l - refLab.l) * 0.55;
      const dA = lab.a - refLab.a;
      const dB = lab.b - refLab.b;
      const dist = dL * dL + dA * dA + dB * dB;
      if (dist < bestDist) {
        bestDist = dist;
        bestFace = ref.face;
      }
    }
    return bestFace;
  }

  private rgbToLab(r: number, g: number, b: number): { l: number; a: number; b: number } {
    const toLinear = (c: number): number => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };

    const rl = toLinear(r);
    const gl = toLinear(g);
    const bl = toLinear(b);

    const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
    const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
    const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

    const fx = f(x);
    const fy = f(y);
    const fz = f(z);

    return {
      l: 116 * fy - 16,
      a: 500 * (fx - fy),
      b: 200 * (fy - fz),
    };
  }

  private hexToFaceName(hex: string, fallback: FaceName): FaceName {
    const normalized = hex.toLowerCase();
    for (const f of CYCLE_FACES) {
      if (FACE_COLORS[f].toLowerCase() === normalized) {
        return f;
      }
    }
    return fallback;
  }
}
