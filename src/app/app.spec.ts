import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { CubeStateService } from './services/cube-state.service';
import { RubikGroupAlgebra } from './math/group-algebra';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  }, 15000);

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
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
});
