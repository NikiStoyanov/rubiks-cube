import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';
import {
  type FaceName,
  type Net2DFaces,
  type StandardMove,
} from '../../../core/models/cube.models';
import {
  AXIS_TURN_CONFIGS,
  BODY_PLASTIC_FILL,
  BODY_PLASTIC_STROKE,
  CUBIE_BODY_FACES,
  HERO_TIMELINE,
  HERO_TOTAL_DURATION_MS,
  MOVE_ACTIVE_STROKE,
  MOVE_DEFS,
  MOVE_MUTED_FILL,
  MOVE_MUTED_STROKE,
  MOVE_TOKEN_COLORS,
  VARIANT_DEFS,
  easeInOutCubic,
  netFaceToGrid,
  rotatePoint,
  type AxisTurnConfig,
  type FaceGrid,
  type MoveVisualDef,
  type MoveVisualVariant,
  type Vec3,
} from './cube-move-visual.data';

export type { MoveVisualVariant } from './cube-move-visual.data';

interface SvgPoly {
  points: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

/**
 * Pure Isometric 3D SVG Preview Component for individual cube moves, grip orientation, and turn rules.
 */
@Component({
  selector: 'app-cube-move-visual',
  templateUrl: './cube-move-visual.component.html',
  styleUrl: './cube-move-visual.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeMoveVisualComponent {
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly move = input<string>('R');
  readonly variant = input<MoveVisualVariant>('move');
  readonly size = input<'sm' | 'md' | 'lg'>('sm');
  readonly previewActive = input<boolean>(false);
  readonly bare = input<boolean>(false);

  readonly shadowId = `mvShadow-${Math.random().toString(36).slice(2, 8)}`;
  readonly currentAngleRad = signal<number>(0);
  readonly heroFrame = signal<{ net: Net2DFaces; move: StandardMove | null; angle: number }>({
    net: HERO_TIMELINE[0].net,
    move: null,
    angle: 0,
  });

  readonly ariaLabel = computed(() =>
    this.languageService.format(this.languageService.t().aria.moveVisualTemplate, {
      label: this.variant() === 'move' ? this.move() : this.variant(),
    }),
  );

  private readonly cx = 88;
  private readonly cy = 78;
  private readonly L = 20;
  private readonly cos30 = 0.8660254;
  private readonly sin30 = 0.5;
  private readonly eLeft = { x: -this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eRight = { x: this.cos30 * this.L, y: -this.sin30 * this.L };
  private readonly eDown = { x: 0, y: this.L };

  private rafId: number | null = null;
  private heroRafId: number | null = null;
  private animStartMs = 0;
  private heroAnimStartMs = 0;

  constructor() {
    effect(() => {
      const active = this.previewActive();
      const v = this.variant();
      const moveKey = this.move();

      untracked(() => this.stopHoverLoop());

      if (!active || v !== 'move' || this.prefersReducedMotion()) {
        this.currentAngleRad.set(0);
        return;
      }

      const turnCfg = AXIS_TURN_CONFIGS[moveKey];
      if (!turnCfg || typeof requestAnimationFrame === 'undefined') {
        this.currentAngleRad.set(0);
        return;
      }

      this.animStartMs = performance.now();
      const loopDurationMs = 1500;

      const tick = (now: number) => {
        const elapsed = (now - this.animStartMs) % loopDurationMs;
        let progress: number;
        if (elapsed < 760) {
          progress = easeInOutCubic(elapsed / 760);
        } else if (elapsed < 1300) {
          progress = 1;
        } else {
          progress = 1 - easeInOutCubic((elapsed - 1300) / 200);
        }

        this.currentAngleRad.set(turnCfg.targetAngleRad * progress);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    });

    effect(() => {
      const v = this.variant();
      untracked(() => this.stopHeroLoop());

      if (
        v !== 'scrambled' ||
        typeof requestAnimationFrame === 'undefined' ||
        this.prefersReducedMotion()
      ) {
        return;
      }

      this.heroAnimStartMs = performance.now();

      const tickHero = (now: number) => {
        const cycleElapsed = (now - this.heroAnimStartMs) % HERO_TOTAL_DURATION_MS;
        this.heroFrame.set(this.evaluateHeroFrame(cycleElapsed));
        this.heroRafId = requestAnimationFrame(tickHero);
      };

      this.heroRafId = requestAnimationFrame(tickHero);
    });

    this.destroyRef.onDestroy(() => {
      this.stopHoverLoop();
      this.stopHeroLoop();
    });
  }

  private prefersReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private stopHoverLoop(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private stopHeroLoop(): void {
    if (this.heroRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.heroRafId);
      this.heroRafId = null;
    }
  }

  evaluateHeroFrame(elapsedMs: number): {
    net: Net2DFaces;
    move: StandardMove | null;
    angle: number;
  } {
    let t =
      ((elapsedMs % HERO_TOTAL_DURATION_MS) + HERO_TOTAL_DURATION_MS) % HERO_TOTAL_DURATION_MS;
    for (const step of HERO_TIMELINE) {
      if (t < step.durationMs) {
        if (!step.move || step.turnMs <= 0) {
          return { net: step.net, move: null, angle: 0 };
        }
        const turnCfg = AXIS_TURN_CONFIGS[step.move];
        if (!turnCfg) {
          return { net: step.net, move: null, angle: 0 };
        }
        const progress = t >= step.turnMs ? 1 : easeInOutCubic(t / step.turnMs);
        return {
          net: step.net,
          move: step.move,
          angle: turnCfg.targetAngleRad * progress,
        };
      }
      t -= step.durationMs;
    }
    return { net: HERO_TIMELINE[0].net, move: null, angle: 0 };
  }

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

  readonly def = computed<MoveVisualDef>(() => {
    const v = this.variant();
    if (v === 'scrambled') {
      const net = this.heroFrame().net;
      return {
        u: netFaceToGrid(net.U),
        f: netFaceToGrid(net.F),
        r: netFaceToGrid(net.R),
        accent: '#38bdf8',
      };
    }
    if (v !== 'move') {
      return VARIANT_DEFS[v];
    }
    return MOVE_DEFS[this.move()] ?? MOVE_DEFS['R'];
  });

  readonly animatedSlicePolygons = computed<SvgPoly[] | null>(() => {
    if (this.variant() === 'scrambled') {
      const frame = this.heroFrame();
      if (!frame.move || Math.abs(frame.angle) < 0.005) {
        return null;
      }
      const turnCfg = AXIS_TURN_CONFIGS[frame.move];
      if (!turnCfg) return null;
      return this.buildAnimated3DSlicePolys(turnCfg, frame.angle, frame.net);
    }

    const angle = this.currentAngleRad();
    if (this.variant() !== 'move' || Math.abs(angle) < 0.005) {
      return null;
    }

    const turnCfg = AXIS_TURN_CONFIGS[this.move()];
    if (!turnCfg) return null;

    return this.buildAnimated3DSlicePolys(turnCfg, angle);
  });

  readonly uPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(
      this.def().u,
      this.pt(3, 3, 0),
      { x: -this.eRight.x, y: -this.eRight.y },
      { x: -this.eLeft.x, y: -this.eLeft.y },
    ),
  );

  readonly fPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.def().f, this.pt(3, 0, 0), this.eDown, {
      x: -this.eLeft.x,
      y: -this.eLeft.y,
    }),
  );

  readonly rPolygons = computed<SvgPoly[]>(() =>
    this.buildFacePolygons(this.def().r, this.pt(0, 0, 0), this.eDown, this.eRight),
  );

  private getExteriorStickerHex(
    net: Net2DFaces,
    face: FaceName,
    ix: number,
    iy: number,
    iz: number,
  ): string {
    switch (face) {
      case 'U':
        return net.U[iz + 1][ix + 1].color;
      case 'D':
        return net.D[1 - iz][ix + 1].color;
      case 'F':
        return net.F[1 - iy][ix + 1].color;
      case 'B':
        return net.B[1 - iy][1 - ix].color;
      case 'L':
        return net.L[1 - iy][iz + 1].color;
      case 'R':
        return net.R[1 - iy][1 - iz].color;
    }
  }

  buildAnimated3DSlicePolys(cfg: AxisTurnConfig, angle: number, net?: Net2DFaces): SvgPoly[] {
    interface DepthPoly extends SvgPoly {
      slab: number;
      cubieDepth: number;
      faceDepth: number;
      isSticker: number;
    }

    const polys: DepthPoly[] = [];
    const hx = this.L * this.cos30;
    const hy = this.L * this.sin30;

    const projectVerts = (
      verts: readonly Vec3[],
      ix: number,
      iy: number,
      iz: number,
      theta: number,
    ) => {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      const pts: string[] = [];

      for (const localV of verts) {
        const wp = rotatePoint(
          { x: ix + localV.x, y: iy + localV.y, z: iz + localV.z },
          cfg.axis,
          theta,
        );
        cx += wp.x;
        cy += wp.y;
        cz += wp.z;
        const sx = (this.cx + hx * (wp.x - wp.z)).toFixed(2);
        const sy = (this.cy + hy * (wp.x + wp.z) - this.L * wp.y).toFixed(2);
        pts.push(`${sx},${sy}`);
      }

      return { points: pts.join(' '), depth: (cx + cy + cz) * 0.25 };
    };

    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const slab = cfg.axis === 'x' ? ix : cfg.axis === 'y' ? iy : iz;
          const inSlice = slab === cfg.sliceCoord;
          const theta = inSlice ? angle : 0;

          const rotCenter = rotatePoint({ x: ix, y: iy, z: iz }, cfg.axis, theta);
          const cubieDepth = rotCenter.x + rotCenter.y + rotCenter.z;

          for (const fd of CUBIE_BODY_FACES) {
            const rotNormal = rotatePoint(fd.normal, cfg.axis, theta);
            if (rotNormal.x + rotNormal.y + rotNormal.z <= 0.01) continue;

            const isExt = fd.isExterior(ix, iy, iz);
            const body = projectVerts(fd.bodyVerts, ix, iy, iz, theta);

            polys.push({
              points: body.points,
              fill: BODY_PLASTIC_FILL,
              stroke: BODY_PLASTIC_STROKE,
              strokeWidth: 0.45,
              slab,
              cubieDepth,
              faceDepth: body.depth,
              isSticker: 0,
            });

            if (isExt) {
              const sticker = projectVerts(fd.stickerVerts, ix, iy, iz, theta);
              polys.push({
                points: sticker.points,
                fill: net
                  ? this.getExteriorStickerHex(net, fd.face, ix, iy, iz)
                  : inSlice
                    ? FACE_COLORS[fd.face]
                    : MOVE_MUTED_FILL,
                stroke: net || inSlice ? MOVE_ACTIVE_STROKE : MOVE_MUTED_STROKE,
                strokeWidth: net || inSlice ? 0.75 : 0.55,
                slab,
                cubieDepth,
                faceDepth: sticker.depth,
                isSticker: 1,
              });
            }
          }
        }
      }
    }

    polys.sort(
      (a, b) =>
        a.slab - b.slab ||
        a.cubieDepth - b.cubieDepth ||
        a.faceDepth - b.faceDepth ||
        a.isSticker - b.isSticker,
    );
    return polys;
  }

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
          fill: MOVE_TOKEN_COLORS[token],
          stroke: isMuted ? MOVE_MUTED_STROKE : MOVE_ACTIVE_STROKE,
          strokeWidth: isMuted ? 0.6 : 0.95,
        });
      }
    }
    return polys;
  }
}
