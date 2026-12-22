import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CubeViewportComponent } from './cube-viewport.component';
import { routes } from '../../../app.routes';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';

describe('CubeViewportComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CubeViewportComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('switches between 3D and 2D view modes with aria-pressed state', () => {
    const fixture = TestBed.createComponent(CubeViewportComponent);
    const cubeState = TestBed.inject(CubeStateService);
    cubeState.setActivePage('math');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const viewBtns = el.querySelectorAll<HTMLButtonElement>('.view-btn');
    expect(viewBtns.length).toBe(2);
    expect(viewBtns[0].getAttribute('aria-pressed')).toBe('true');
    expect(viewBtns[1].getAttribute('aria-pressed')).toBe('false');

    viewBtns[1].click();
    fixture.detectChanges();
    expect(cubeState.viewMode()).toBe('2d');
    expect(viewBtns[1].getAttribute('aria-pressed')).toBe('true');

    // Status overlay shown on /math page
    expect(el.querySelector('.status-overlay')).not.toBeNull();
    fixture.componentInstance.handlePieceClick('edge', 2);
    expect(cubeState.selectedPieceType()).toBe('edge');
    expect(cubeState.selectedPieceId()).toBe(2);
  });

  it('displays paint toolbar on /custom and supports brush selection, reset, blank clear, and exit', () => {
    const fixture = TestBed.createComponent(CubeViewportComponent);
    const cubeState = TestBed.inject(CubeStateService);
    cubeState.setActivePage('custom');
    cubeState.set3DPaintMode(true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.paint-3d-toolbar')).not.toBeNull();

    const swatches = el.querySelectorAll<HTMLButtonElement>('.pill-color-btn');
    expect(swatches.length).toBe(6);
    swatches[5].click(); // R
    fixture.detectChanges();
    expect(cubeState.activeBrushColor()).toBe('R');

    fixture.componentInstance.handle2DPaint({ face: 'U', row: 0, col: 0 });
    expect(cubeState.customNet().U[0][0].color).toBe(FACE_COLORS.R);

    fixture.componentInstance.clearCustomNetToBlank();
    expect(cubeState.customNet().U[0][0].color).toBe('#334155');

    fixture.componentInstance.resetCustomNetToSolved();
    expect(cubeState.customNet().U[0][0].color).toBe(FACE_COLORS.U);

    el.querySelector<HTMLButtonElement>('.btn-close-paint')!.click();
    fixture.detectChanges();
    expect(cubeState.is3DPaintMode()).toBe(false);
    expect(el.querySelector('.paint-3d-toolbar')).toBeNull();
  });

  it('synchronizes all RxJS cube events, highlight filters, and renderer teardown cleanly', () => {
    const fixture = TestBed.createComponent(CubeViewportComponent);
    const comp = fixture.componentInstance;
    const cubeState = TestBed.inject(CubeStateService);

    const calls = {
      animateMove: 0,
      applyCustomState: 0,
      resetToIdentity: 0,
      applyMoveInstant: 0,
      focusFace: 0,
      applyNetColors: 0,
      resetCamera: 0,
      handleResize: 0,
      setHighlight: 0,
      destroy: 0,
    };

    const mockRenderer = {
      animationSpeed: 0.22,
      enableSwipeToTurn: true,
      isPaintMode: false,
      isAnimating: false,
      animateMove: (_m: string, cb?: () => void) => {
        calls.animateMove++;
        cb?.();
      },
      applyCustomState: () => {
        calls.applyCustomState++;
      },
      resetToIdentity: () => {
        calls.resetToIdentity++;
      },
      applyMoveInstant: () => {
        calls.applyMoveInstant++;
      },
      focusFace: () => {
        calls.focusFace++;
      },
      applyNetColors: () => {
        calls.applyNetColors++;
      },
      resetCamera: () => {
        calls.resetCamera++;
      },
      handleResize: () => {
        calls.handleResize++;
      },
      setHighlight: () => {
        calls.setHighlight++;
      },
      destroy: () => {
        calls.destroy++;
      },
    };

    cubeState.setActivePage('math');
    comp.cubeRenderer.set(mockRenderer as never);
    fixture.detectChanges();

    comp.handleApplyMove('R');
    cubeState.applyAlgorithm('U F');
    cubeState.tamperState('twist');
    comp.handleReset();
    comp.handleScramble();
    cubeState.focusCameraFace('U');
    cubeState.resetCustomNetToSolved();
    comp.handleResetCamera();

    cubeState.setActiveTab('cycles');
    cubeState.setCycleFilter('corners');
    fixture.detectChanges();
    cubeState.setCycleFilter('edges');
    fixture.detectChanges();
    cubeState.setCycleFilter('all');
    fixture.detectChanges();

    cubeState.setActivePage('custom');
    comp.toggle3DPaintMode();
    expect(cubeState.is3DPaintMode()).toBe(true);

    expect(calls.animateMove).toBeGreaterThanOrEqual(3);
    expect(calls.applyCustomState).toBeGreaterThanOrEqual(1);
    expect(calls.resetToIdentity).toBeGreaterThanOrEqual(2);
    expect(calls.applyMoveInstant).toBe(20);
    expect(calls.focusFace).toBe(1);
    expect(calls.applyNetColors).toBeGreaterThanOrEqual(1);
    expect(calls.resetCamera).toBe(1);
    expect(calls.setHighlight).toBeGreaterThan(0);

    fixture.destroy();
    expect(calls.destroy).toBe(1);
  });
});
