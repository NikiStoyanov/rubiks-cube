import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Controls3DComponent } from './controls-3d.component';
import { routes } from '../../../app.routes';
import { CubeStateService } from '../../../core/services/cube-state.service';

describe('Controls3DComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Controls3DComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('keeps Share link and Solve button under the cube and navigates to /solve when solvable', () => {
    const fixture = TestBed.createComponent(Controls3DComponent);
    const cubeState = TestBed.inject(CubeStateService);
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // Share is a routed anchor pointing to /share
    const shareLink = el.querySelector<HTMLAnchorElement>('a.btn-share-header');
    expect(shareLink?.getAttribute('href')).toBe('/share');

    // Solve button disabled on solved cube
    const solveBtn = el.querySelector<HTMLButtonElement>('button.btn-solve')!;
    expect(solveBtn.disabled).toBe(true);

    // Scramble enables Solve button and clicking navigates to /solve
    cubeState.applyMove('R');
    fixture.detectChanges();
    expect(solveBtn.disabled).toBe(false);
    solveBtn.click();
    expect(navSpy).toHaveBeenCalledWith('/solve');
  });

  it('emits face, inverse, double, slice moves and supports undo/redo with move history tape', () => {
    const fixture = TestBed.createComponent(Controls3DComponent);
    const comp = fixture.componentInstance;
    const cubeState = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const emittedMoves: string[] = [];
    let resetCount = 0;
    let scrambleCount = 0;
    comp.move.subscribe((m) => emittedMoves.push(m));
    comp.reset.subscribe(() => resetCount++);
    comp.scramble.subscribe(() => scrambleCount++);

    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.face-U')!.click();
    el.querySelector<HTMLButtonElement>('.face-btn-inv')!.click();
    el.querySelector<HTMLButtonElement>('.face-btn-double')!.click();
    el.querySelector<HTMLButtonElement>('.slice-btn-main')!.click();
    el.querySelector<HTMLButtonElement>('.btn-reset')!.click();
    el.querySelector<HTMLButtonElement>('.btn-scramble')!.click();

    expect(emittedMoves).toEqual(['U', "U'", 'U2', 'M']);
    expect(resetCount).toBe(1);
    expect(scrambleCount).toBe(1);

    // Move history tape + Undo / Redo
    expect(el.querySelector('.history-empty-hint')).not.toBeNull();
    cubeState.applyMove('R');
    cubeState.applyMove('U');
    fixture.detectChanges();
    expect(el.querySelectorAll('.history-move-chip').length).toBe(2);

    const historyBtns = el.querySelectorAll<HTMLButtonElement>('.btn-history-ctrl');
    historyBtns[0].click(); // Undo
    fixture.detectChanges();
    expect(cubeState.moveHistory()).toEqual(['R']);

    historyBtns[1].click(); // Redo
    fixture.detectChanges();
    expect(cubeState.moveHistory()).toEqual(['R', 'U']);
  });
});
