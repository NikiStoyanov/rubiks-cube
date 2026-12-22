import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ShortcutsComponent } from './shortcuts.component';
import { CubeStateService } from '../../core/services/cube-state.service';

describe('ShortcutsComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ShortcutsComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders h1, all shortcut cards, and disabled warning banner when single-key shortcuts are off', () => {
    const fixture = TestBed.createComponent(ShortcutsComponent);
    const cubeState = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelectorAll('section.shortcut-card').length).toBe(5);
    expect(el.querySelector('.shortcuts-disabled-banner')).toBeNull();

    cubeState.setShortcutsEnabled(false);
    fixture.detectChanges();
    const banner = el.querySelector('.shortcuts-disabled-banner');
    expect(banner).not.toBeNull();
    expect(banner?.querySelector('a')?.getAttribute('href')).toBe('/settings');
  });
});
