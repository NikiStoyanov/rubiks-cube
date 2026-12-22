import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';
import { type Language } from '../../core/i18n/translations.types';
import { CubeStateService } from '../../core/services/cube-state.service';
import { SoundService } from '../../core/services/sound.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
})
export class SettingsComponent {
  private readonly languageService = inject(LanguageService);
  private readonly cubeStateService = inject(CubeStateService);
  readonly soundService = inject(SoundService);
  private readonly toastService = inject(ToastService);

  readonly t = this.languageService.t;
  readonly language = this.languageService.language;
  readonly animSpeed = this.cubeStateService.animSpeed;
  readonly explodeFactor = this.cubeStateService.explodeFactor;
  readonly showCycleArrows = this.cubeStateService.showCycleArrows;
  readonly swipeToTurn = this.cubeStateService.swipeToTurn;
  readonly shortcutsEnabled = this.cubeStateService.shortcutsEnabled;

  readonly speedPercent = computed(() => Math.round((this.animSpeed() / 0.45) * 100));
  readonly explodePercent = computed(() => Math.round(this.explodeFactor() * 100));

  readonly currentSpeedLabel = computed<string>(() => {
    const spd = this.animSpeed();
    if (spd > 0.3) return this.t().speedFast;
    if (spd < 0.12) return this.t().speedSlow;
    return this.t().speedMed;
  });

  setPresetSpeed(spd: number): void {
    this.cubeStateService.setAnimSpeed(spd);
  }

  onSpeedInput(event: Event): void {
    const val = parseFloat((event.target as HTMLInputElement).value);
    this.cubeStateService.setAnimSpeed(val);
  }

  onExplodeInput(event: Event): void {
    const val = parseFloat((event.target as HTMLInputElement).value);
    this.cubeStateService.setExplodeFactor(val);
  }

  toggleCycleArrows(): void {
    this.cubeStateService.setShowCycleArrows(!this.showCycleArrows());
  }

  toggleSwipeToTurn(): void {
    this.cubeStateService.setSwipeToTurn(!this.swipeToTurn());
  }

  toggleShortcutsEnabled(): void {
    this.cubeStateService.setShortcutsEnabled(!this.shortcutsEnabled());
  }

  setLanguage(lang: Language): void {
    this.languageService.setLanguage(lang);
  }

  toggleSound(): void {
    this.soundService.toggleMute();
  }

  testSound(): void {
    this.soundService.playTurnSound(false, true);
  }

  resetDefaults(): void {
    this.cubeStateService.resetSettingsToDefault();
    this.soundService.setMuted(false);
    this.toastService.show(this.t().settingsResetSuccess);
  }
}
