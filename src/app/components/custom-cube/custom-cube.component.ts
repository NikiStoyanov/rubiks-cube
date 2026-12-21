import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { CubeStateService } from '../../services/cube-state.service';
import { LanguageService } from '../../services/language.service';
import {
  RubikGroupAlgebra,
  FACE_COLORS,
  FACE_NAMES,
  type ReconstructionResult,
} from '../../math/group-algebra';
import { WebcamScannerComponent } from './webcam-scanner/webcam-scanner.component';

@Component({
  selector: 'app-custom-cube',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WebcamScannerComponent],
  templateUrl: './custom-cube.component.html',
  styleUrl: './custom-cube.component.css',
})
export class CustomCubeComponent implements OnInit {
  private readonly cubeStateService = inject(CubeStateService);
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly language = this.languageService.language;
  readonly t = this.languageService.t;
  readonly isBg = computed(() => this.language() === 'bg');

  readonly faceNames = FACE_NAMES;
  readonly faceColors = FACE_COLORS;

  readonly reconstruction = computed<ReconstructionResult>(() =>
    RubikGroupAlgebra.reconstructFrom2DNet(this.cubeStateService.customNet()),
  );
  readonly colorCounts = computed(() => this.reconstruction().colorCounts);
  readonly readyColorsCount = computed(
    () => this.faceNames.filter((f) => this.colorCounts()[f] === 9).length,
  );
  readonly orbitValidation = computed(() => this.reconstruction().orbitValidation);
  readonly isSolvable = computed(() => !!this.orbitValidation()?.isValidOrbit);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cubeStateService.set3DPaintMode(false);
    });
  }

  ngOnInit(): void {
    this.cubeStateService.set3DPaintMode(true);
  }

  showLeft2DNet(): void {
    this.cubeStateService.setViewMode('2d');
  }
}
