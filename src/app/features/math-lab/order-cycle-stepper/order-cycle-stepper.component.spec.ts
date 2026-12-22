import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { OrderCycleStepperComponent } from './order-cycle-stepper.component';

describe('OrderCycleStepperComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderCycleStepperComponent],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('selects presets, recomputes order on custom input, steps cyclically, and resets counter', () => {
    const fixture = TestBed.createComponent(OrderCycleStepperComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(comp.order()).toBe(6);
    expect(el.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('100');

    // Select R U preset (ord = 105)
    const presetBtns = el.querySelectorAll<HTMLButtonElement>('.order-preset-btn');
    presetBtns[3].click();
    fixture.detectChanges();
    expect(comp.order()).toBe(105);

    // Custom input R2 (ord = 2)
    comp.onAlgoInputChange('R2');
    fixture.detectChanges();
    expect(comp.order()).toBe(2);

    // Step once -> step 1/2, step again -> wraps to 0
    comp.applyAlgorithm.subscribe((req) => req.onComplete?.());
    comp.handleStepOnce();
    expect(comp.currentStep()).toBe(1);
    expect(comp.progressPercent()).toBe(50);

    comp.handleStepOnce();
    expect(comp.currentStep()).toBe(0);

    // Auto-play runs through full order and stops at identity
    vi.useFakeTimers();
    comp.toggleAutoPlay();
    fixture.detectChanges();
    expect(comp.isAutoPlaying()).toBe(true);

    vi.advanceTimersByTime(400);
    fixture.detectChanges();
    expect(comp.currentStep()).toBe(1);

    comp.handleResetCounter();
    expect(comp.currentStep()).toBe(0);
    expect(comp.isAutoPlaying()).toBe(false);
  });
});
