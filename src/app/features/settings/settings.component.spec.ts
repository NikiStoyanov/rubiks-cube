import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SettingsComponent } from './settings.component';
import { CubeStateService } from '../../core/services/cube-state.service';
import { LanguageService } from '../../core/i18n/language.service';
import { SoundService } from '../../core/services/sound.service';
import { ToastService } from '../../core/services/toast.service';

describe('SettingsComponent', () => {
  let component: SettingsComponent;
  let fixture: ComponentFixture<SettingsComponent>;
  let cubeStateService: CubeStateService;
  let languageService: LanguageService;
  let soundService: SoundService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsComponent);
    component = fixture.componentInstance;
    cubeStateService = TestBed.inject(CubeStateService);
    languageService = TestBed.inject(LanguageService);
    soundService = TestBed.inject(SoundService);
    fixture.detectChanges();
  });

  it('renders visible h1, labeled sliders, and 4 role=switch controls', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelectorAll('[role="switch"]').length).toBe(4);
    expect(el.querySelector('#settings-speed-slider')?.getAttribute('aria-valuetext')).toBeTruthy();
    expect(el.querySelector('#settings-explode-slider')?.getAttribute('aria-valuetext')).toBe('0%');
  });

  it('updates animation speed via presets and range slider', () => {
    component.setPresetSpeed(0.08);
    expect(cubeStateService.animSpeed()).toBe(0.08);
    expect(component.currentSpeedLabel()).toBe(languageService.t().speedSlow);

    component.setPresetSpeed(0.42);
    expect(cubeStateService.animSpeed()).toBe(0.42);
    expect(component.currentSpeedLabel()).toBe(languageService.t().speedFast);

    const speedInput = fixture.nativeElement.querySelector(
      '#settings-speed-slider',
    ) as HTMLInputElement;
    speedInput.value = '0.22';
    speedInput.dispatchEvent(new Event('input'));
    expect(cubeStateService.animSpeed()).toBe(0.22);
    expect(component.currentSpeedLabel()).toBe(languageService.t().speedMed);
  });

  it('updates language, audio, swipe, cycle arrows, shortcutsEnabled, explode slider, and resets defaults', () => {
    const toastSpy = vi.spyOn(TestBed.inject(ToastService), 'show');
    const soundSpy = vi.spyOn(soundService, 'playTurnSound');

    component.setLanguage('bg');
    expect(languageService.language()).toBe('bg');
    component.setLanguage('en');
    expect(languageService.language()).toBe('en');

    component.toggleSound();
    expect(soundService.isMuted()).toBe(true);
    component.testSound();
    expect(soundSpy).toHaveBeenCalledWith(false, true);

    component.toggleSwipeToTurn();
    expect(cubeStateService.swipeToTurn()).toBe(false);

    component.toggleCycleArrows();
    expect(cubeStateService.showCycleArrows()).toBe(false);

    component.toggleShortcutsEnabled();
    expect(cubeStateService.shortcutsEnabled()).toBe(false);

    const explodeInput = fixture.nativeElement.querySelector(
      '#settings-explode-slider',
    ) as HTMLInputElement;
    explodeInput.value = '0.6';
    explodeInput.dispatchEvent(new Event('input'));
    expect(cubeStateService.explodeFactor()).toBe(0.6);

    // Click rendered switch buttons, language buttons, speed presets, and reset button via DOM
    const el = fixture.nativeElement as HTMLElement;
    el.querySelectorAll<HTMLButtonElement>('[role="switch"]').forEach((btn) => btn.click());
    el.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((btn) => btn.click());
    el.querySelectorAll<HTMLButtonElement>('.speed-preset-btn').forEach((btn) => btn.click());
    el.querySelector<HTMLButtonElement>('.btn-reset-defaults')?.click();
    fixture.detectChanges();

    component.resetDefaults();
    expect(cubeStateService.animSpeed()).toBe(0.22);
    expect(cubeStateService.showCycleArrows()).toBe(true);
    expect(cubeStateService.swipeToTurn()).toBe(true);
    expect(cubeStateService.shortcutsEnabled()).toBe(true);
    expect(cubeStateService.explodeFactor()).toBe(0);
    expect(soundService.isMuted()).toBe(false);
    expect(toastSpy).toHaveBeenCalled();
  });
});
