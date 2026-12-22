import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';
import { type FaceName } from '../../../core/models/cube.models';
import {
  CASE_SPECS,
  FRONT_FACE_TOKEN_MAP,
  GOAL_SPECS,
  STEP_ACTIVE_STROKE,
  STEP_MUTED_STROKE,
  STEP_TOKEN_COLORS,
  remapFaceGrid,
  type CubeDiagramSpec,
  type FaceGrid,
} from './cube-step-visual.data';

interface SvgPoly {
  points: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  isMuted: boolean;
}

/**
 * Pure Isometric 3D SVG Visual Component for Rubik's Cube Solving Steps and Sub-Cases.
 */
@Component({
  selector: 'app-cube-step-visual',
  templateUrl: './cube-step-visual.component.html',
  styleUrl: './cube-step-visual.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeStepVisualComponent {
  private readonly languageService = inject(LanguageService);

  readonly t = this.languageService.t;
  readonly stepId = input.required<string>();
  readonly caseId = input<string | undefined>(undefined);
  readonly mode = input<'goal' | 'case'>('goal');
  readonly size = input<'xs' | 'sm' | 'md' | 'lg'>('md');
  readonly frontFace = input<FaceName>('F');
  readonly label = input<string>('');
  readonly showCaption = input<boolean>(true);

  readonly leftFaceColor = computed<string>(
    () => FACE_COLORS[FRONT_FACE_TOKEN_MAP[this.frontFace()]['L']],
  );

  readonly shadowGradId = `cubeShadow-${Math.random().toString(36).slice(2, 8)}`;

  private readonly cx = 88;
  private readonly cy = 78;
  private readonly L = 20;
  private readonly cos30 = 0.8660254;
  private readonly sin30 = 0.5;

  private readonly eLeft = { x: -this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eRight = { x: this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eDown = { x: 0, y: this.L };

  private pt(leftSteps: number, rightSteps: number, downSteps: number): { x: number; y: number } {
    return {
      x: +(
        this.cx +
        leftSteps * this.eLeft.x +
        rightSteps * this.eRight.x +
        downSteps * this.eDown.x
      ).toFixed(2),
      y: +(
        this.cy +
        leftSteps * this.eLeft.y +
        rightSteps * this.eRight.y +
        downSteps * this.eDown.y
      ).toFixed(2),
    };
  }

  private fmt(p: { x: number; y: number }): string {
    return `${p.x},${p.y}`;
  }

  readonly outerHexPoints = [
    this.pt(3, 3, 0),
    this.pt(0, 3, 0),
    this.pt(0, 3, 3),
    this.pt(0, 0, 3),
    this.pt(3, 0, 3),
    this.pt(3, 0, 0),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly fFaceOverlayPoints = [
    this.pt(3, 0, 0),
    this.pt(0, 0, 0),
    this.pt(0, 0, 3),
    this.pt(3, 0, 3),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly rFaceOverlayPoints = [
    this.pt(0, 0, 0),
    this.pt(0, 3, 0),
    this.pt(0, 3, 3),
    this.pt(0, 0, 3),
  ]
    .map((p) => this.fmt(p))
    .join(' ');

  readonly innerRidgePath = (() => {
    const c = this.pt(0, 0, 0);
    const ufl = this.pt(3, 0, 0);
    const ubr = this.pt(0, 3, 0);
    const dfr = this.pt(0, 0, 3);
    return `M ${c.x} ${c.y} L ${ufl.x} ${ufl.y} M ${c.x} ${c.y} L ${ubr.x} ${ubr.y} M ${c.x} ${c.y} L ${dfr.x} ${dfr.y}`;
  })();

  readonly spec = computed<CubeDiagramSpec>(() => {
    const baseSpec =
      this.mode() === 'case' && this.caseId() && CASE_SPECS[this.caseId()!]
        ? CASE_SPECS[this.caseId()!]
        : (GOAL_SPECS[this.stepId()] ?? GOAL_SPECS['orient_yellow_corners_solved']);

    const ff = this.frontFace();
    if (ff !== 'F' && this.stepId() in GOAL_SPECS) {
      const map = FRONT_FACE_TOKEN_MAP[ff];
      return {
        ...baseSpec,
        u: remapFaceGrid(baseSpec.u, map),
        f: remapFaceGrid(baseSpec.f, map),
        r: remapFaceGrid(baseSpec.r, map),
        d: baseSpec.d ? remapFaceGrid(baseSpec.d, map) : undefined,
      };
    }
    return baseSpec;
  });

  readonly uPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(
      this.spec().u,
      this.pt(3, 3, 0),
      { x: -this.eRight.x, y: -this.eRight.y },
      { x: -this.eLeft.x, y: -this.eLeft.y },
    ),
  );

  readonly fPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.spec().f, this.pt(3, 0, 0), this.eDown, {
      x: -this.eLeft.x,
      y: -this.eLeft.y,
    }),
  );

  readonly rPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.spec().r, this.pt(0, 0, 0), this.eDown, this.eRight),
  );

  readonly dCells = computed(() => {
    const dGrid = this.spec().d;
    if (!dGrid) return [];
    const cells: { row: number; col: number; fill: string; stroke: string }[] = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const token = dGrid[row][col];
        const isMuted = token === 'X';
        cells.push({
          row,
          col,
          fill: STEP_TOKEN_COLORS[token],
          stroke: isMuted ? STEP_MUTED_STROKE : STEP_ACTIVE_STROKE,
        });
      }
    }
    return cells;
  });

  readonly ariaLabel = computed(() =>
    this.languageService.format(this.t().aria.stepVisualTemplate, {
      label: this.label() || this.caseId() || this.stepId(),
    }),
  );

  readonly bottomPlateTitle = computed(() => this.t().visualBottomPlate);

  readonly viewCaption = computed(() =>
    this.spec().d ? this.t().visualCaptionWithBottom : this.t().visualCaptionStandard,
  );

  private buildFacePolygons(
    grid: FaceGrid,
    origin: { x: number; y: number },
    vRow: { x: number; y: number },
    vCol: { x: number; y: number },
  ): SvgPoly[] {
    const pad = 0.085;
    const polys: SvgPoly[] = [];

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const token = grid[r][c];
        const isMuted = token === 'X';
        const r0 = r + pad;
        const r1 = r + 1 - pad;
        const c0 = c + pad;
        const c1 = c + 1 - pad;

        const corner = (rr: number, cc: number) =>
          `${(origin.x + rr * vRow.x + cc * vCol.x).toFixed(2)},${(origin.y + rr * vRow.y + cc * vCol.y).toFixed(2)}`;

        polys.push({
          points: `${corner(r0, c0)} ${corner(r0, c1)} ${corner(r1, c1)} ${corner(r1, c0)}`,
          fill: STEP_TOKEN_COLORS[token],
          stroke: isMuted ? STEP_MUTED_STROKE : STEP_ACTIVE_STROKE,
          strokeWidth: isMuted ? 0.6 : 0.95,
          isMuted,
        });
      }
    }
    return polys;
  }
}
