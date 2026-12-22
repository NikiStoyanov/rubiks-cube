import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ShareComponent } from './share.component';
import { CubeStateService } from '../../core/services/cube-state.service';
import { ShareService } from '../../core/services/share.service';
import { ToastService } from '../../core/services/toast.service';

describe('ShareComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShareComponent],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('displays solved, solvable, and invalid status states and copies URL, moves, and facelets', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ShareComponent);
    const comp = fixture.componentInstance;
    const cubeState = TestBed.inject(CubeStateService);
    const shareService = TestBed.inject(ShareService);
    const toastService = TestBed.inject(ToastService);

    const copySpy = vi.spyOn(shareService, 'copyToClipboard').mockResolvedValue(true);
    const toastSpy = vi.spyOn(toastService, 'show');

    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('.status-text--solved')).not.toBeNull();
    expect(el.querySelector('#share-moves-input')).toBeNull();

    // Apply moves -> solvable state + scramble moves field visible
    cubeState.applyMove('R');
    cubeState.applyMove('U');
    fixture.detectChanges();
    expect(el.querySelector('.status-text--solvable')).not.toBeNull();
    expect(el.querySelector('#share-moves-input')).not.toBeNull();
    expect(comp.shareMoves()).toBe('R U');
    expect(comp.shareFaceletStr().length).toBe(54);

    // Click input select + copy buttons directly in DOM
    const urlInput = el.querySelector<HTMLInputElement>('#share-url-input')!;
    const selectSpy = vi.spyOn(urlInput, 'select');
    urlInput.click();
    expect(selectSpy).toHaveBeenCalledTimes(1);

    // Copy link, moves, and facelets
    await comp.copyShareLink();
    expect(comp.isLinkCopied()).toBe(true);
    await comp.copyMoves();
    expect(comp.isMovesCopied()).toBe(true);
    await comp.copyFacelets();
    expect(comp.isFaceletsCopied()).toBe(true);
    expect(copySpy).toHaveBeenCalledTimes(3);
    expect(toastSpy).toHaveBeenCalledTimes(3);

    vi.advanceTimersByTime(2600);
    expect(comp.isLinkCopied()).toBe(false);
    expect(comp.isMovesCopied()).toBe(false);
    expect(comp.isFaceletsCopied()).toBe(false);

    // Invalid tampered state
    cubeState.tamperState('twist');
    fixture.detectChanges();
    expect(el.querySelector('.status-text--invalid')).not.toBeNull();

    // Native share delegates cleanly
    const nativeSpy = vi.spyOn(shareService, 'shareViaNative').mockResolvedValue();
    await comp.shareViaNative();
    expect(nativeSpy).toHaveBeenCalledTimes(1);
  });
});
