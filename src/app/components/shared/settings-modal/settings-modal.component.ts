import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { LanguageService } from '../../../services/language.service';
import { CubeStateService } from '../../../services/cube-state.service';
import { SoundService } from '../../../services/sound.service';
import { ToastService } from '../../../services/toast.service';
import { ViewMode } from '../../../types/cube';

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="settings-card animate-fade-in">
        <!-- Modal Header -->
        <div class="settings-header">
          <div class="settings-header-left">
            <div class="settings-header-icon">
              <svg
                class="icon-lg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path
                  d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
                />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <div>
              <h2 class="settings-title">
                <span>{{ t().settingsTitle }}</span>
              </h2>
              <p class="settings-subtitle">{{ t().settingsSubtitle }}</p>
            </div>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="settings-close-btn"
            [title]="t().settingsCloseBtn"
          >
            &times;
          </button>
        </div>

        <!-- Modal Scrollable Content -->
        <div class="settings-body custom-scrollbar">
          <!-- 1. Rotation & Animation Speed (Бързина на въртене) -->
          <section class="settings-section">
            <div class="section-head">
              <div class="section-head-left">
                <div class="section-icon section-icon--amber">
                  <svg
                    class="icon-md"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="m12 14 4-4" />
                    <path d="M3.34 19a10 10 0 1 1 17.32 0" />
                  </svg>
                </div>
                <div>
                  <h3 class="section-title">{{ t().settingsMotionSection }}</h3>
                  <p class="section-desc">{{ t().settingsMotionDesc }}</p>
                </div>
              </div>

              <div>
                <span class="speed-badge">
                  {{ currentSpeedLabel() }} ({{ Math.round((animSpeed() / 0.45) * 100) }}%)
                </span>
              </div>
            </div>

            <!-- Speed Presets -->
            <div class="speed-presets-grid">
              <button
                type="button"
                (click)="setPresetSpeed(0.08)"
                class="speed-preset-btn"
                [class.is-active]="animSpeed() <= 0.12"
              >
                <span>🐢</span>
                <span>{{ t().settingsSpeedSlow }}</span>
              </button>
              <button
                type="button"
                (click)="setPresetSpeed(0.22)"
                class="speed-preset-btn"
                [class.is-active]="animSpeed() > 0.12 && animSpeed() <= 0.3"
              >
                <span>⚡</span>
                <span>{{ t().settingsSpeedNormal }}</span>
              </button>
              <button
                type="button"
                (click)="setPresetSpeed(0.42)"
                class="speed-preset-btn"
                [class.is-active]="animSpeed() > 0.3"
              >
                <span>🚀</span>
                <span>{{ t().settingsSpeedFast }}</span>
              </button>
            </div>

            <!-- Continuous Speed Slider -->
            <div class="slider-row">
              <span class="slider-bound">0.05</span>
              <input
                type="range"
                min="0.05"
                max="0.45"
                step="0.01"
                [value]="animSpeed()"
                (input)="onSpeedInput($event)"
                class="range-input range-input--amber"
              />
              <span class="slider-bound">0.45</span>
            </div>
          </section>

          <!-- 2. Interface Language (Език) -->
          <section class="settings-section">
            <div class="section-head-left">
              <div class="section-icon section-icon--cyan">
                <svg
                  class="icon-md"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="m5 8 6 6" />
                  <path d="m4 14 6-6 2-3" />
                  <path d="M2 5h12" />
                  <path d="M7 2h1" />
                  <path d="m22 22-5-10-5 10" />
                  <path d="M14 18h6" />
                </svg>
              </div>
              <div>
                <h3 class="section-title">{{ t().settingsLanguageSection }}</h3>
                <p class="section-desc">
                  {{ language() === 'bg' ? 'Текущ език: Български' : 'Current Language: English' }}
                </p>
              </div>
            </div>

            <!-- Two Segmented Language Cards -->
            <div class="lang-grid">
              <!-- Bulgarian -->
              <button
                type="button"
                (click)="setLanguage('bg')"
                class="lang-card"
                [class.is-active]="language() === 'bg'"
              >
                <div class="lang-card-left">
                  <span class="lang-flag">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 600 360"
                      width="60"
                      height="36"
                      aria-label="Българско знаме"
                    >
                      <rect width="600" height="120" fill="#ffffff" />
                      <rect y="120" width="600" height="120" fill="#00966e" />
                      <rect y="240" width="600" height="120" fill="#d62612" />
                    </svg>
                  </span>
                  <div>
                    <div class="lang-name">Български (BG)</div>
                  </div>
                </div>
                @if (language() === 'bg') {
                  <div class="lang-check">✓</div>
                }
              </button>

              <!-- English -->
              <button
                type="button"
                (click)="setLanguage('en')"
                class="lang-card"
                [class.is-active]="language() === 'en'"
              >
                <div class="lang-card-left">
                  <span class="lang-flag">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 60 30"
                      width="60"
                      height="30"
                      aria-label="Знаме на Великобритания"
                    >
                      <clipPath id="gb-s">
                        <path d="M0,0 v30 h60 v-30 z" />
                      </clipPath>
                      <clipPath id="gb-t">
                        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
                      </clipPath>
                      <g clip-path="url(#gb-s)">
                        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
                        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6" />
                        <path
                          d="M0,0 L60,30 M60,0 L0,30"
                          clip-path="url(#gb-t)"
                          stroke="#C8102E"
                          stroke-width="4"
                        />
                        <path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10" />
                        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6" />
                      </g>
                    </svg>
                  </span>
                  <div>
                    <div class="lang-name">English (EN)</div>
                  </div>
                </div>
                @if (language() === 'en') {
                  <div class="lang-check">✓</div>
                }
              </button>
            </div>
          </section>

          <!-- 3. Audio & Sound FX (Звуци) -->
          <section class="settings-section">
            <div class="section-head">
              <div class="section-head-left">
                <div
                  class="section-icon"
                  [class.section-icon--emerald]="!soundService.isMuted()"
                  [class.section-icon--muted]="soundService.isMuted()"
                >
                  @if (!soundService.isMuted()) {
                    <svg
                      class="icon-md"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  } @else {
                    <svg
                      class="icon-md"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <line x1="22" x2="16" y1="9" y2="15" />
                      <line x1="16" x2="22" y1="9" y2="15" />
                    </svg>
                  }
                </div>
                <div>
                  <h3 class="section-title">{{ t().settingsAudioSection }}</h3>
                  <p class="section-desc">{{ t().settingsAudioDesc }}</p>
                </div>
              </div>

              <!-- On/Off Switch Button -->
              <button
                type="button"
                (click)="toggleSound()"
                class="sound-switch-btn"
                [class.is-on]="!soundService.isMuted()"
              >
                <span
                  class="sound-dot"
                  [class.is-on]="!soundService.isMuted()"
                  [class.animate-pulse]="!soundService.isMuted()"
                ></span>
                <span>{{ !soundService.isMuted() ? t().soundOn : t().soundOff }}</span>
              </button>
            </div>

            <!-- Test Sound Button -->
            <div class="sound-test-row">
              <span class="sound-test-label">{{ t().settingsAudioToggle }}</span>
              <button
                type="button"
                (click)="testSound()"
                class="sound-test-btn"
                [title]="t().settingsAudioTestLabel"
              >
                <svg
                  class="icon-sm sound-test-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span>{{ t().settingsAudioTest }}</span>
              </button>
            </div>
          </section>

          <!-- 4. 3D Visualization & View Mode (3D Визуализация и Изглед) -->
          <section class="settings-section settings-section--spacious">
            <div class="section-head-left">
              <div class="section-icon section-icon--indigo">
                <svg
                  class="icon-md"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path
                    d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
                  />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </div>
              <div>
                <h3 class="section-title">{{ t().settingsViewSection }}</h3>
                <p class="section-desc">
                  {{ t().cycleVectorsToggle }}, {{ t().explodedView }} & {{ t().viewModeSetting }}
                </p>
              </div>
            </div>

            <!-- Swipe to Turn Toggle -->
            <div class="setting-row">
              <div>
                <div class="setting-row-title">{{ t().swipeToTurnToggle }}</div>
                <div class="setting-row-desc">{{ t().swipeToTurnDesc }}</div>
              </div>
              <button
                type="button"
                (click)="toggleSwipeToTurn()"
                class="toggle-track"
                [class.is-cyan]="swipeToTurn()"
              >
                <div class="toggle-knob" [class.is-on]="swipeToTurn()"></div>
              </button>
            </div>

            <!-- Cycle Vectors Toggle -->
            <div class="setting-row">
              <div>
                <div class="setting-row-title">{{ t().cycleVectorsToggle }}</div>
                <div class="setting-row-desc">{{ t().settingsCycleArrowsDesc }}</div>
              </div>
              <button
                type="button"
                (click)="toggleCycleArrows()"
                class="toggle-track"
                [class.is-indigo]="showCycleArrows()"
              >
                <div class="toggle-knob" [class.is-on]="showCycleArrows()"></div>
              </button>
            </div>

            <!-- Exploded View Slider -->
            <div class="setting-row--col">
              <div class="explode-header">
                <div>
                  <span class="setting-row-title">{{ t().explodedView }}</span>
                  <span class="setting-row-desc">{{ t().settingsExplodedDesc }}</span>
                </div>
                <span class="explode-val"> {{ Math.round(explodeFactor() * 100) }}% </span>
              </div>
              <div class="slider-row">
                <span class="slider-bound--dim">0%</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  [value]="explodeFactor()"
                  (input)="onExplodeInput($event)"
                  class="range-input range-input--cyan"
                />
                <span class="slider-bound--dim">100%</span>
              </div>
            </div>
          </section>
        </div>

        <!-- Modal Footer -->
        <div class="settings-footer">
          <button type="button" (click)="resetDefaults()" class="reset-defaults-btn">
            <svg
              class="icon-sm"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>{{ t().settingsResetDefaults }}</span>
          </button>

          <button type="button" (click)="close.emit()" class="close-footer-btn">
            {{ t().settingsCloseBtn }}
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    .settings-card {
      width: 100%;
      background: #0f172a;
      border: 1px solid rgba(51, 65, 85, 0.8);
      border-radius: 1rem;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .settings-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid #1e293b;
      background: rgba(15, 23, 42, 0.9);
      flex-shrink: 0;
    }

    .settings-header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .settings-header-icon {
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 0.75rem;
      background: rgba(6, 182, 212, 0.15);
      border: 1px solid rgba(6, 182, 212, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #22d3ee;
      box-shadow: 0 1px 2px rgba(6, 182, 212, 0.2);
      flex-shrink: 0;
    }

    .settings-title {
      font-size: 1rem;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.025em;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0;
    }

    @media (min-width: 640px) {
      .settings-title {
        font-size: 1.125rem;
      }
    }

    .settings-pref-badge {
      font-size: 0.65rem;
      font-family: var(--font-mono);
      padding: 0.125rem 0.375rem;
      border-radius: 0.25rem;
      background: #083344;
      color: #67e8f9;
      border: 1px solid #155e75;
    }

    .settings-subtitle {
      font-size: 0.75rem;
      color: #94a3b8;
      margin-top: 0.125rem;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .settings-close-btn {
      width: 2rem;
      height: 2rem;
      border-radius: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #94a3b8;
      font-size: 1.25rem;
      line-height: 1;
      transition:
        color 0.15s ease,
        background-color 0.15s ease;
    }

    .settings-close-btn:hover {
      color: #ffffff;
      background: #1e293b;
    }

    .settings-body {
      padding: 1.25rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      font-size: 0.875rem;
    }

    .settings-section {
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(51, 65, 85, 0.6);
      border-radius: 0.75rem;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .settings-section--spacious {
      gap: 1rem;
    }

    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .section-head-left {
      display: flex;
      align-items: center;
      gap: 0.625rem;
    }

    .section-icon {
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid;
      flex-shrink: 0;
    }

    .section-icon--amber {
      background: rgba(245, 158, 11, 0.15);
      border-color: rgba(245, 158, 11, 0.3);
      color: #fbbf24;
    }

    .section-icon--cyan {
      background: rgba(6, 182, 212, 0.15);
      border-color: rgba(6, 182, 212, 0.3);
      color: #22d3ee;
    }

    .section-icon--emerald {
      background: rgba(16, 185, 129, 0.15);
      border-color: rgba(16, 185, 129, 0.3);
      color: #34d399;
    }

    .section-icon--muted {
      background: rgba(51, 65, 85, 0.4);
      border-color: rgba(71, 85, 105, 0.4);
      color: #94a3b8;
    }

    .section-icon--indigo {
      background: rgba(99, 102, 241, 0.15);
      border-color: rgba(99, 102, 241, 0.3);
      color: #818cf8;
    }

    .section-title {
      font-size: 0.875rem;
      font-weight: 600;
      color: #ffffff;
      margin: 0;
    }

    .section-desc {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .speed-badge {
      font-size: 0.75rem;
      font-family: var(--font-mono);
      padding: 0.125rem 0.5rem;
      border-radius: 9999px;
      background: #0f172a;
      border: 1px solid #334155;
      color: #fcd34d;
      font-weight: 700;
    }

    .speed-presets-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.5rem;
      padding-top: 0.25rem;
    }

    .speed-preset-btn {
      padding: 0.375rem 0.5rem;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-weight: 500;
      border: 1px solid rgba(51, 65, 85, 0.6);
      background: rgba(15, 23, 42, 0.6);
      color: #cbd5e1;
      transition: all 0.15s ease;
      text-align: center;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.375rem;
    }

    .speed-preset-btn:hover {
      background: rgba(30, 41, 59, 0.9);
    }

    .speed-preset-btn.is-active {
      background: rgba(245, 158, 11, 0.2);
      border-color: rgba(245, 158, 11, 0.6);
      color: #fcd34d;
      font-weight: 700;
      box-shadow: var(--shadow-sm);
    }

    .slider-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-top: 0.25rem;
    }

    .slider-bound {
      font-size: 0.75rem;
      color: #94a3b8;
      font-family: var(--font-mono);
    }

    .slider-bound--dim {
      font-size: 0.7rem;
      color: #64748b;
      font-family: var(--font-mono);
    }

    .range-input {
      flex: 1;
      height: 0.5rem;
      background: #0f172a;
      border-radius: 0.5rem;
      appearance: none;
      cursor: pointer;
    }

    .range-input--amber {
      accent-color: #fbbf24;
    }

    .range-input--cyan {
      background: #1e293b;
      accent-color: #22d3ee;
    }

    .test-turn-btn {
      margin-left: 0.5rem;
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.4);
      color: #fcd34d;
      font-size: 0.75rem;
      font-weight: 500;
      transition: background-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.375rem;
      flex-shrink: 0;
    }

    .test-turn-btn:hover {
      background: rgba(245, 158, 11, 0.25);
    }

    .lang-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      padding-top: 0.25rem;
    }

    .lang-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem;
      border-radius: 0.75rem;
      border: 1px solid rgba(51, 65, 85, 0.6);
      background: rgba(15, 23, 42, 0.6);
      color: #cbd5e1;
      text-align: left;
      transition: all 0.15s ease;
      cursor: pointer;
    }

    .lang-card:hover {
      background: rgba(30, 41, 59, 0.8);
    }

    .lang-card.is-active {
      background: rgba(8, 51, 68, 0.4);
      border-color: #06b6d4;
      color: #ffffff;
      box-shadow:
        0 4px 6px rgba(22, 78, 99, 0.3),
        0 0 0 1px rgba(6, 182, 212, 0.5);
    }

    .lang-card-left {
      display: flex;
      align-items: center;
      gap: 0.625rem;
    }

    .lang-flag {
      font-size: 1.25rem;
    }

    .lang-name {
      font-weight: 700;
      font-size: 0.75rem;
    }

    @media (min-width: 640px) {
      .lang-name {
        font-size: 0.875rem;
      }
    }

    .lang-code {
      font-size: 0.65rem;
      color: #94a3b8;
      font-family: var(--font-mono);
    }

    .lang-check {
      width: 1.25rem;
      height: 1.25rem;
      border-radius: 9999px;
      background: #06b6d4;
      color: #020617;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      font-weight: 700;
    }

    .sound-switch-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      border: 1px solid #334155;
      background: #0f172a;
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 600;
      transition: all 0.15s ease;
    }

    .sound-switch-btn:hover {
      color: #e2e8f0;
    }

    .sound-switch-btn.is-on {
      background: rgba(16, 185, 129, 0.2);
      border-color: rgba(16, 185, 129, 0.6);
      color: #6ee7b7;
    }

    .sound-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 9999px;
      background: #64748b;
    }

    .sound-dot.is-on {
      background: #34d399;
    }

    .sound-test-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 0.25rem;
      border-top: 1px solid rgba(51, 65, 85, 0.4);
      font-size: 0.75rem;
    }

    .sound-test-label {
      color: #94a3b8;
    }

    .sound-test-btn {
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      background: #0f172a;
      border: 1px solid #334155;
      color: #e2e8f0;
      font-size: 0.75rem;
      font-weight: 500;
      transition: border-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.375rem;
    }

    .sound-test-btn:hover {
      border-color: #64748b;
    }

    .sound-test-icon {
      color: #22d3ee;
    }

    .setting-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.625rem;
      border-radius: 0.5rem;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(51, 65, 85, 0.4);
    }

    .setting-row--col {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.625rem;
      border-radius: 0.5rem;
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(51, 65, 85, 0.4);
    }

    .setting-row-title {
      font-weight: 500;
      font-size: 0.75rem;
      color: #e2e8f0;
    }

    .setting-row-desc {
      font-size: 0.68rem;
      color: #94a3b8;
      display: block;
    }

    .toggle-track {
      width: 2.75rem;
      height: 1.5rem;
      border-radius: 9999px;
      padding: 0.125rem;
      transition: background-color 0.2s ease-in-out;
      flex-shrink: 0;
      background: #334155;
    }

    .toggle-track.is-cyan {
      background: #06b6d4;
    }

    .toggle-track.is-indigo {
      background: #4f46e5;
    }

    .toggle-knob {
      width: 1.25rem;
      height: 1.25rem;
      border-radius: 9999px;
      background: #ffffff;
      box-shadow: var(--shadow-md);
      transition: transform 0.2s ease-in-out;
      transform: translateX(0);
    }

    .toggle-knob.is-on {
      transform: translateX(1.25rem);
    }

    .explode-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.75rem;
    }

    .explode-val {
      font-family: var(--font-mono);
      color: #22d3ee;
      font-weight: 700;
      font-size: 0.75rem;
      background: rgba(15, 23, 42, 0.9);
      padding: 0.125rem 0.5rem;
      border-radius: 0.25rem;
      border: 1px solid #334155;
    }

    .view-switch-group {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      background: rgba(15, 23, 42, 0.9);
      padding: 0.25rem;
      border-radius: 0.5rem;
      border: 1px solid #334155;
    }

    .view-switch-btn {
      padding: 0.25rem 0.625rem;
      border-radius: 0.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: #94a3b8;
      transition: all 0.15s ease;
    }

    .view-switch-btn:hover {
      color: #ffffff;
    }

    .view-switch-btn.is-active {
      background: #06b6d4;
      color: #020617;
      font-weight: 700;
      box-shadow: var(--shadow-sm);
    }

    .shortcuts-link-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.875rem;
      border-radius: 0.75rem;
      background: rgba(30, 41, 59, 0.4);
      border: 1px solid rgba(51, 65, 85, 0.4);
      font-size: 0.75rem;
    }

    .shortcuts-kbd {
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 0.25rem;
      background: rgba(51, 65, 85, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #cbd5e1;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .shortcuts-open-btn {
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      background: #1e293b;
      border: 1px solid #475569;
      color: #67e8f9;
      font-size: 0.75rem;
      font-weight: 600;
      transition: border-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .shortcuts-open-btn:hover {
      border-color: #94a3b8;
    }

    .settings-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.875rem 1.25rem;
      border-top: 1px solid #1e293b;
      background: rgba(15, 23, 42, 0.9);
      flex-shrink: 0;
    }

    .reset-defaults-btn {
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: #fda4af;
      border: 1px solid rgba(244, 63, 94, 0.3);
      transition: background-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.375rem;
    }

    .reset-defaults-btn:hover {
      background: rgba(244, 63, 94, 0.1);
    }

    .close-footer-btn {
      padding: 0.375rem 1.25rem;
      border-radius: 0.5rem;
      background: #0891b2;
      color: #ffffff;
      font-weight: 600;
      font-size: 0.75rem;
      transition: background-color 0.15s ease;
      box-shadow: 0 4px 6px rgba(22, 78, 99, 0.3);
    }

    .close-footer-btn:hover {
      background: #06b6d4;
    }

    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.6);
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #334155;
      border-radius: 9999px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: #475569;
    }
  `,
})
export class SettingsModalComponent {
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
  readonly viewMode = this.cubeStateService.viewMode;
  readonly Math = Math;

  isOpen = input<boolean>(false);
  close = output<void>();
  openShortcuts = output<void>();
  testMove = output<void>();

  currentSpeedLabel(): string {
    const spd = this.animSpeed();
    if (spd > 0.3) return this.t().speedFast;
    if (spd < 0.12) return this.t().speedSlow;
    return this.t().speedMed;
  }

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

  setViewMode(mode: ViewMode): void {
    this.cubeStateService.setViewMode(mode);
  }

  setLanguage(lang: 'bg' | 'en'): void {
    this.languageService.setLanguage(lang);
  }

  toggleSound(): void {
    this.soundService.toggleMute();
  }

  testSound(): void {
    this.soundService.playTurnSound(false, true);
  }

  triggerTestMove(): void {
    this.testMove.emit();
  }

  resetDefaults(): void {
    this.cubeStateService.resetSettingsToDefault();
    this.soundService.setMuted(false);
    this.toastService.show(this.t().settingsResetSuccess);
  }
}
