import { TestBed } from '@angular/core/testing';
import { CustomCubeComponent } from './custom-cube.component';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';
import { type ReconstructionError } from '../../../core/models/cube.models';

describe('CustomCubeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomCubeComponent],
    }).compileComponents();
  });

  it('renders sr-only h1, live state validator card above camera scanner, and manages 3D paint mode', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    const validator = el.querySelector('.state-validator-card');
    const scanner = el.querySelector('app-webcam-scanner');

    expect(validator).not.toBeNull();
    expect(scanner).not.toBeNull();
    expect(
      Boolean(validator!.compareDocumentPosition(scanner!) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    expect(el.querySelectorAll('.color-count-chip').length).toBe(6);
    expect(el.querySelector('.state-validator-card.is-ok')).not.toBeNull();
    expect(el.querySelectorAll('.inv-chip.ok').length).toBe(3);
    expect(cubeStateService.is3DPaintMode()).toBe(true);

    fixture.destroy();
    expect(cubeStateService.is3DPaintMode()).toBe(false);
  }, 15000);

  it('updates live validator diagnostics for tampered cosets, incomplete paints, and all error codes', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    const comp = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    const twisted = RubikGroupAlgebra.simulateCornerTwist(
      RubikGroupAlgebra.createIdentityState(),
      0,
      1,
    );
    cubeStateService.setCustomNet(RubikGroupAlgebra.compute2DNet(twisted));
    fixture.detectChanges();
    expect(el.querySelector('.state-validator-card.is-error')).not.toBeNull();
    expect(el.querySelectorAll('.inv-chip.error').length).toBe(1);

    cubeStateService.clearCustomNetToBlank();
    fixture.detectChanges();
    expect(el.querySelector('.state-validator-card.is-warning')).not.toBeNull();
    expect(el.querySelector('.validator-errors-list')).not.toBeNull();

    cubeStateService.setViewMode('3d');
    comp.showLeft2DNet();
    expect(cubeStateService.viewMode()).toBe('2d');

    // Verify all 11 ReconstructionError formatting branches
    const allErrors: ReconstructionError[] = [
      { code: 'MISSING_FACE', face: 'U' },
      { code: 'INVALID_COLOR_COUNT', face: 'R', count: 7 },
      { code: 'CORNER_UNIDENTIFIED', slotName: 'UFL' },
      { code: 'CORNER_DUPLICATE_COLORS', slotName: 'UFL', faces: ['U', 'U', 'F'] },
      { code: 'CORNER_IMPOSSIBLE_COLORS', slotName: 'UFL', faces: ['U', 'D', 'F'] },
      { code: 'CORNER_MIRRORED', slotName: 'UFR', pieceName: 'UFR', faces: ['U', 'R', 'F'] },
      { code: 'CORNER_DUPLICATE_PIECE', slotName: 'UFR', pieceName: 'UFL' },
      { code: 'EDGE_UNIDENTIFIED', slotName: 'UF' },
      { code: 'EDGE_DUPLICATE_COLORS', slotName: 'UF', faces: ['U', 'U'] },
      { code: 'EDGE_IMPOSSIBLE_COLORS', slotName: 'UF', faces: ['U', 'D'] },
      { code: 'EDGE_DUPLICATE_PIECE', slotName: 'UR', pieceName: 'UF' },
    ];
    for (const err of allErrors) {
      expect(comp.formatError(err).length).toBeGreaterThan(5);
    }
  });

  it('allows single-sticker editing after scanning completes and keeps validator synced', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    fixture.detectChanges();

    const scannerEl = fixture.nativeElement.querySelector('app-webcam-scanner') as HTMLElement;
    const captureBtn = scannerEl.querySelector<HTMLButtonElement>('.btn-capture-face')!;
    for (let i = 0; i < 6; i++) {
      captureBtn.click();
      fixture.detectChanges();
    }

    expect(scannerEl.querySelector('.cam-complete-banner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.state-validator-card.is-ok')).not.toBeNull();

    const editableCell = scannerEl.querySelector<HTMLButtonElement>(
      '.preview-cell-btn:not(.is-center)',
    )!;
    editableCell.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.state-validator-card.is-warning')).not.toBeNull();

    for (let i = 0; i < 5; i++) {
      editableCell.click();
    }
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.state-validator-card.is-ok')).not.toBeNull();
  });
});
