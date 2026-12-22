import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays toast message and clears automatically after timeout', () => {
    const service = TestBed.inject(ToastService);
    expect(service.message()).toBeNull();

    service.show('Saved!', 1500);
    expect(service.message()).toBe('Saved!');

    vi.advanceTimersByTime(1499);
    expect(service.message()).toBe('Saved!');

    vi.advanceTimersByTime(1);
    expect(service.message()).toBeNull();
  });

  it('replaces previous timer on rapid consecutive toasts and supports manual dismiss()', () => {
    const service = TestBed.inject(ToastService);
    service.show('First', 1000);
    vi.advanceTimersByTime(600);

    service.show('Second', 1000);
    vi.advanceTimersByTime(600);
    expect(service.message()).toBe('Second');

    service.dismiss();
    expect(service.message()).toBeNull();
  });
});
