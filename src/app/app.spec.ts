import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { CubeStateService } from './core/services/cube-state.service';
import { RubikGroupAlgebra } from './core/math/group-algebra';
import { type HighlightConfig, type RubiksCube3D } from './core/engine/cube-renderer';
import { CubeViewportComponent } from './layout/cube-stage/cube-viewport/cube-viewport.component';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
      deferBlockBehavior: DeferBlockBehavior.Playthrough,
    }).compileComponents();
  });

  it('should create the app and render skip link, single h1, and accessible landmarks', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('a.skip-link')?.getAttribute('href')).toBe('#main-content');
    expect(compiled.querySelector('main#main-content')).not.toBeNull();
    expect(compiled.querySelector('header img.logo-img')?.getAttribute('src')).toBe('logo.svg');
    expect(compiled.querySelector('header h1')).toBeNull();
    expect(compiled.querySelectorAll('h1').length).toBe(1);
    expect(compiled.querySelector('h1')?.textContent).toContain('Rubik');
  }, 15000);

  it('renders exactly one h1 on every routed page including former modals (/solve, /share, /settings, /shortcuts)', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    for (const url of [
      '/',
      '/tutorial',
      '/custom',
      '/math',
      '/validator',
      '/solve',
      '/share',
      '/settings',
      '/shortcuts',
    ]) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('h1').length, `Expected single <h1> on ${url}`).toBe(1);
    }
  }, 20000);

  it('keeps rotation hints outside the cube stage and keeps Share/Solve under the cube, not in header', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/tutorial');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const headerHrefs = Array.from(compiled.querySelectorAll('app-header a')).map((a) =>
      a.getAttribute('href'),
    );
    expect(headerHrefs).not.toContain('/share');
    expect(headerHrefs).not.toContain('/solve');
    expect(compiled.querySelector('app-controls-3d a.btn-share-header')).not.toBeNull();
    expect(compiled.querySelector('app-controls-3d button.btn-solve')).not.toBeNull();

    const stage = compiled.querySelector('.viewport-stage');
    const topBar = compiled.querySelector('.viewport-top-bar');
    const instructionTag = compiled.querySelector('.canvas-instruction-tag');
    expect(stage?.contains(topBar!)).toBe(false);
    expect(stage?.contains(instructionTag!)).toBe(false);
  }, 15000);

  it('preserves cube state and custom net across page navigation', async () => {
    const router = TestBed.inject(Router);
    const cubeStateService = TestBed.inject(CubeStateService);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/math');
    fixture.detectChanges();
    await fixture.whenStable();

    cubeStateService.applyAlgorithm("R U F' D2");
    const expectedState = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const expectedNet = cubeStateService.net2DFaces();

    for (const targetUrl of ['/tutorial', '/custom', '/validator', '/share', '/', '/math']) {
      await router.navigateByUrl(targetUrl);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(cubeStateService.isSolved()).toBe(false);
      expect(cubeStateService.cubeState()).toEqual(expectedState);
      expect(cubeStateService.customNet()).toEqual(expectedNet);
    }
  }, 20000);

  it('paints the left 2D net directly with the brush in /custom while leaving camera scanning on the right', async () => {
    const router = TestBed.inject(Router);
    const cubeStateService = TestBed.inject(CubeStateService);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/custom');
    fixture.detectChanges();
    await fixture.whenStable();

    cubeStateService.setViewMode('2d');
    cubeStateService.setActiveBrushColor('R');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.paint-3d-toolbar')).not.toBeNull();
    expect(compiled.querySelector('app-custom-cube app-webcam-scanner')).not.toBeNull();

    const u00Sticker = compiled.querySelector(
      '.net-mount app-cube-2d .face-U .sticker-btn',
    ) as HTMLButtonElement;
    u00Sticker.click();
    fixture.detectChanges();

    expect(cubeStateService.customNet().U[0][0].color).toBe('#ef4444');
  }, 15000);

  it('forwards corner-only and edge-only cycle filters from UI to 3D renderer highlights', async () => {
    const router = TestBed.inject(Router);
    const cubeStateService = TestBed.inject(CubeStateService);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/math');
    cubeStateService.setActiveTab('cycles');
    cubeStateService.setShowCycleArrows(true);
    cubeStateService.setCycleFilter('all');
    cubeStateService.applyAlgorithm('R');
    fixture.detectChanges();
    await fixture.whenStable();

    const setHighlight = vi.fn<(cfg: HighlightConfig) => void>();
    const stubRenderer = {
      animationSpeed: 0.22,
      enableSwipeToTurn: true,
      isPaintMode: false,
      handleResize: vi.fn(),
      setExplode: vi.fn(),
      setHighlight,
      animateMove: vi.fn((_m: string, cb?: () => void) => cb?.()),
      destroy: vi.fn(),
    };

    const viewport = fixture.debugElement.query(By.directive(CubeViewportComponent))
      .componentInstance as CubeViewportComponent;

    try {
      viewport.cubeRenderer.set(stubRenderer as unknown as RubiksCube3D);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const filterBtns = el.querySelectorAll<HTMLButtonElement>(
        'app-cycle-notation-panel .cycle-filter-btn',
      );
      expect(filterBtns.length).toBe(3);

      const allCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(allCall?.showCycleArrows).toBe(true);
      expect(allCall?.cycleData?.length).toBe(2);

      filterBtns[1].click();
      fixture.detectChanges();
      const cornersCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(cornersCall?.cycleData?.length).toBe(1);
      expect(cornersCall?.cycleData?.[0].elements.every((name) => name.length === 3)).toBe(true);

      filterBtns[2].click();
      fixture.detectChanges();
      const edgesCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(edgesCall?.cycleData?.length).toBe(1);
      expect(edgesCall?.cycleData?.[0].elements.every((name) => name.length === 2)).toBe(true);

      filterBtns[0].click();
      cubeStateService.applyMove('U');
      fixture.detectChanges();
      const cumulativeCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(cumulativeCall?.cycleData?.some((c) => c.elements.length >= 5)).toBe(true);

      const scopeBtns = el.querySelectorAll<HTMLButtonElement>(
        'app-cycle-notation-panel .cycle-scope-btn',
      );
      scopeBtns[1].click();
      fixture.detectChanges();
      const lastOnlyCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(lastOnlyCall?.cycleData?.every((c) => c.length === 4)).toBe(true);
    } finally {
      viewport.cubeRenderer.set(null);
      cubeStateService.setCycleFilter('all');
      cubeStateService.setCycleScope('cumulative');
    }
  }, 15000);

  it('navigates to /shortcuts via global ? shortcut and renders aria-live toast notifications', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/math');
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/shortcuts');
    expect(fixture.nativeElement.querySelector('app-shortcuts')).not.toBeNull();

    fixture.componentInstance.toastService.show('Test notice');
    fixture.detectChanges();
    const toast = fixture.nativeElement.querySelector('.toast-banner') as HTMLElement;
    expect(toast).not.toBeNull();
    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.getAttribute('aria-live')).toBe('polite');
  }, 15000);

  it('renders a semantic contentinfo footer on Home (full) and Tutorial (compact)', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const footerEl = compiled.querySelector('footer.app-footer');
    expect(footerEl).not.toBeNull();
    expect(footerEl!.closest('main')).toBeNull();
    expect(footerEl!.classList.contains('compact')).toBe(false);
    expect(footerEl!.querySelectorAll('a.footer-nav-link').length).toBe(5);

    await router.navigateByUrl('/tutorial');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compactFooter = compiled.querySelector('footer.app-footer');
    expect(compactFooter!.classList.contains('compact')).toBe(true);
    expect(compactFooter!.querySelectorAll('a.footer-compact-link').length).toBe(5);
  }, 15000);

  it('exits 3D paint mode when navigating away from /custom and loads shared ?moves URLs', async () => {
    const router = TestBed.inject(Router);
    const cubeStateService = TestBed.inject(CubeStateService);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/custom');
    cubeStateService.set3DPaintMode(true);
    fixture.detectChanges();
    expect(cubeStateService.is3DPaintMode()).toBe(true);

    await router.navigateByUrl('/math?moves=R_U');
    fixture.detectChanges();
    expect(cubeStateService.is3DPaintMode()).toBe(false);
    expect(cubeStateService.moveHistory()).toEqual(['R', 'U']);
    expect(fixture.componentInstance.toastMessage()).toBeTruthy();
  }, 15000);
});
