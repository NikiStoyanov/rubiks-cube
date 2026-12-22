import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-order-cycle-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './order-cycle-stepper.component.html',
  styleUrl: './order-cycle-stepper.component.css',
})
export class OrderCycleStepperComponent {
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  readonly t = this.languageService.t;

  readonly isSolved = input<boolean>(true);
  readonly isAnimating = input<boolean>(false);

  readonly applyAlgorithm = output<{ algo: string; onComplete?: () => void }>();

  readonly selectedAlgo = signal<string>("R U R' U'");
  readonly order = signal<number>(6);
  readonly currentStep = signal<number>(0);
  readonly isAutoPlaying = signal<boolean>(false);

  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly presets = computed(() => {
    const op = this.t().orderPresets;
    return [
      { id: 'r2u2', name: op.r2u2, alg: 'R2 U2', order: 6 },
      { id: 'sune', name: op.sune, alg: "R U R' U R U2 R'", order: 6 },
      { id: 'sliceMU', name: op.sliceMU, alg: "M' U", order: 56 },
      { id: 'ru', name: op.ru, alg: 'R U', order: 105 },
      {
        id: 'superflip',
        name: op.superflip,
        alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
        order: 2,
      },
    ];
  });

  readonly progressPercent = computed(() => {
    const ord = this.order();
    const step = this.currentStep();
    return Math.min(100, Math.round((step / ord) * 100));
  });

  readonly displayProgressPercent = computed(() =>
    this.currentStep() === 0 ? 100 : this.progressPercent(),
  );

  constructor() {
    effect(() => {
      const auto = this.isAutoPlaying();
      const anim = this.isAnimating();
      const algo = this.selectedAlgo();
      const ord = this.order();

      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }

      if (auto && !anim) {
        this.timer = setTimeout(() => {
          this.applyAlgorithm.emit({
            algo,
            onComplete: () => {
              const next = this.currentStep() + 1;
              if (next >= ord) {
                this.isAutoPlaying.set(false);
                this.currentStep.set(0);
              } else {
                this.currentStep.set(next);
              }
            },
          });
        }, 350);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.timer) {
        clearTimeout(this.timer);
      }
    });
  }

  selectPreset(alg: string): void {
    this.selectedAlgo.set(alg);
    const ord = RubikGroupAlgebra.computeElementOrder(alg);
    this.order.set(ord);
    this.currentStep.set(0);
    this.isAutoPlaying.set(false);
  }

  onAlgoInputChange(val: string): void {
    this.selectedAlgo.set(val);
    const ord = RubikGroupAlgebra.computeElementOrder(val);
    this.order.set(ord);
    this.currentStep.set(0);
    this.isAutoPlaying.set(false);
  }

  handleStepOnce(): void {
    if (this.isAnimating()) return;
    this.applyAlgorithm.emit({
      algo: this.selectedAlgo(),
      onComplete: () => {
        this.currentStep.update((s) => (s + 1) % this.order());
      },
    });
  }

  toggleAutoPlay(): void {
    this.isAutoPlaying.update((v) => !v);
  }

  handleResetCounter(): void {
    this.currentStep.set(0);
    this.isAutoPlaying.set(false);
  }
}
