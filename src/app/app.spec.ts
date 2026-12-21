import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { CubeStateService } from './services/cube-state.service';
import { RubikGroupAlgebra } from './math/group-algebra';
import { type RubiksCube3D, type HighlightConfig } from './3d/CubeRenderer';
import { CubeViewportComponent } from './components/cube/cube-viewport/cube-viewport.component';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
      deferBlockBehavior: DeferBlockBehavior.Playthrough,
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  }, 15000);

  it('should render title', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('header img.logo-img')?.getAttribute('src')).toBe('logo.svg');
    expect(compiled.querySelector('header h1')).toBeNull();
    expect(compiled.querySelectorAll('h1').length).toBe(1);
    expect(compiled.querySelector('h1')?.textContent).toContain('Rubik');
  }, 15000);

  it('hides live algebra HUD and keeps rotation hints outside the cube stage', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/tutorial');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-algebra-hud')).toBeNull();

    const stage = compiled.querySelector('.viewport-stage');
    const topBar = compiled.querySelector('.viewport-top-bar');
    const instructionTag = compiled.querySelector('.canvas-instruction-tag');

    expect(stage).not.toBeNull();
    expect(topBar).not.toBeNull();
    expect(instructionTag).not.toBeNull();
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

    for (const targetUrl of ['/tutorial', '/custom', '/validator', '/', '/math']) {
      await router.navigateByUrl(targetUrl);
      fixture.detectChanges();
      await fixture.whenStable();
      if (targetUrl === '/tutorial') {
        await new Promise((r) => setTimeout(r, 220));
      }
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
    expect(u00Sticker).not.toBeNull();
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

      // All: contains both 1 corner 4-cycle and 1 edge 4-cycle (total 2 cycles)
      const allCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(allCall?.showCycleArrows).toBe(true);
      expect(allCall?.cycleData?.length).toBe(2);

      // Click Corners only -> only 3-char corner names (UFR, UBR, ...)
      filterBtns[1].click();
      fixture.detectChanges();
      const cornersCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(cornersCall?.cycleData?.length).toBe(1);
      expect(cornersCall?.cycleData?.[0].elements.every((name) => name.length === 3)).toBe(true);

      // Click Edges only -> only 2-char edge names (UR, BR, ...)
      filterBtns[2].click();
      fixture.detectChanges();
      const edgesCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(edgesCall?.cycleData?.length).toBe(1);
      expect(edgesCall?.cycleData?.[0].elements.every((name) => name.length === 2)).toBe(true);

      // Apply manual move U after R -> cumulative scope expands to R U cycles across both layers,
      // while switching scope button to Last Move isolates only U's cycles
      filterBtns[0].click();
      cubeStateService.applyMove('U');
      fixture.detectChanges();
      const cumulativeCall = setHighlight.mock.calls.at(-1)?.[0];
      expect(cumulativeCall?.cycleData?.some((c) => c.elements.length >= 5)).toBe(true);

      const scopeBtns = el.querySelectorAll<HTMLButtonElement>(
        'app-cycle-notation-panel .cycle-scope-btn',
      );
      expect(scopeBtns.length).toBe(2);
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

  it('toggles header panels, closes on Escape, and opens shortcuts via ?', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/math');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const settingsBtn = compiled.querySelector(
      'app-header .btn-settings-header',
    ) as HTMLButtonElement;
    expect(settingsBtn).not.toBeNull();

    // Open shortcuts via global '?' key
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.activePanel()).toBe('shortcuts');
    expect(compiled.querySelector('app-workspace-panels app-shortcuts-modal')).not.toBeNull();

    // Close active panel via Escape key
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.activePanel()).toBeNull();
  }, 15000);

  it('renders a semantic contentinfo footer on Home (full) and Tutorial (compact)', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const headerHost = compiled.querySelector('app-header') as HTMLElement;
    expect(headerHost).not.toBeNull();
    expect(getComputedStyle(headerHost).position).toBe('sticky');
    expect(getComputedStyle(headerHost).top).toBe('0px');
    const footerEl = compiled.querySelector('footer.app-footer');
    expect(footerEl).not.toBeNull();
    expect(footerEl!.closest('main')).toBeNull();
    expect(footerEl!.classList.contains('compact')).toBe(false);
    expect(footerEl!.querySelectorAll('a.footer-nav-link').length).toBe(5);
    expect(footerEl!.querySelector('img.footer-logo-img')?.getAttribute('src')).toBe('logo.svg');
    expect(compiled.querySelectorAll('h1').length).toBe(1);

    await router.navigateByUrl('/tutorial');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compactFooter = compiled.querySelector('footer.app-footer');
    expect(compactFooter).not.toBeNull();
    expect(compactFooter!.classList.contains('compact')).toBe(true);
    expect(compactFooter!.querySelectorAll('a.footer-compact-link').length).toBe(5);
  }, 15000);
});
