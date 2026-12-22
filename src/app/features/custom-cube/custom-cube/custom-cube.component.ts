import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { FACE_COLORS, FACE_NAMES } from '../../../core/math/group-algebra';
import { type ReconstructionError } from '../../../core/models/cube.models';
import { WebcamScannerComponent } from '../webcam-scanner/webcam-scanner.component';

@Component({
  selector: 'app-custom-cube',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WebcamScannerComponent],
  templateUrl: './custom-cube.component.html',
  styleUrl: './custom-cube.component.css',
})
export class CustomCubeComponent implements OnInit {
  private readonly cubeStateService = inject(CubeStateService);
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly t = this.languageService.t;
  readonly faceNames = FACE_NAMES;
  readonly faceColors = FACE_COLORS;

  readonly reconstruction = this.cubeStateService.customReconstruction;
  readonly colorCounts = computed(() => this.reconstruction().colorCounts);
  readonly orbitValidation = computed(() => this.reconstruction().orbitValidation);
  readonly isSolvable = computed(() => !!this.orbitValidation()?.isValidOrbit);

  readonly formattedErrors = computed<string[]>(() =>
    this.reconstruction().errors.map((err) => this.formatError(err)),
  );

  readonly moreErrorsText = computed<string>(() => {
    const extra = Math.max(0, this.reconstruction().errors.length - 2);
    return this.languageService.format(this.t().customMoreErrorsTemplate, { count: extra });
  });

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

  formatError(err: ReconstructionError): string {
    const ve = this.t().validationErrors;
    switch (err.code) {
      case 'MISSING_FACE':
        return this.languageService.format(ve.missingFace, { face: err.face });
      case 'INVALID_COLOR_COUNT':
        return this.languageService.format(ve.invalidColorCount, {
          face: err.face,
          count: err.count,
        });
      case 'CORNER_UNIDENTIFIED':
        return this.languageService.format(ve.cornerUnidentified, { slot: err.slotName });
      case 'CORNER_DUPLICATE_COLORS':
        return this.languageService.format(ve.cornerDuplicateColors, {
          slot: err.slotName,
          faces: err.faces.join(', '),
        });
      case 'CORNER_IMPOSSIBLE_COLORS':
        return this.languageService.format(ve.cornerImpossibleColors, {
          slot: err.slotName,
          faces: err.faces.join(', '),
        });
      case 'CORNER_MIRRORED':
        return this.languageService.format(ve.cornerMirrored, {
          slot: err.slotName,
          faces: err.faces.join(', '),
        });
      case 'CORNER_DUPLICATE_PIECE':
        return this.languageService.format(ve.cornerDuplicatePiece, {
          piece: err.pieceName,
          slot: err.slotName,
        });
      case 'EDGE_UNIDENTIFIED':
        return this.languageService.format(ve.edgeUnidentified, { slot: err.slotName });
      case 'EDGE_DUPLICATE_COLORS':
        return this.languageService.format(ve.edgeDuplicateColors, {
          slot: err.slotName,
          faces: err.faces.join(', '),
        });
      case 'EDGE_IMPOSSIBLE_COLORS':
        return this.languageService.format(ve.edgeImpossibleColors, {
          slot: err.slotName,
          faces: err.faces.join(', '),
        });
      case 'EDGE_DUPLICATE_PIECE':
        return this.languageService.format(ve.edgeDuplicatePiece, {
          piece: err.pieceName,
          slot: err.slotName,
        });
    }
  }
}
