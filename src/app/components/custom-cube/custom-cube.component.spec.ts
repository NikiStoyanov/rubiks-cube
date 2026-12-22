import { TestBed } from '@angular/core/testing';
import { CustomCubeComponent } from './custom-cube.component';
import { CubeStateService } from '../../services/cube-state.service';
import { RubikGroupAlgebra } from '../../math/group-algebra';

describe('CustomCubeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomCubeComponent],
    }).compileComponents();
  });

  it('renders the live state validator card directly above the camera scanner', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const validator = el.querySelector('.state-validator-card');
    const scanner = el.querySelector('app-webcam-scanner');

    expect(validator).not.toBeNull();
    expect(scanner).not.toBeNull();
    // Validator precedes camera scanner in DOM order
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

  it('updates live validator diagnostics for tampered cosets, incomplete paints, and camera switch', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    // Tampered single-corner twist -> valid 9x6 counts, violated orbit invariant
    const twisted = RubikGroupAlgebra.simulateCornerTwist(
      RubikGroupAlgebra.createIdentityState(),
      0,
      1,
    );
    cubeStateService.setCustomNet(RubikGroupAlgebra.compute2DNet(twisted));
    fixture.detectChanges();

    expect(el.querySelector('.state-validator-card.is-error')).not.toBeNull();
    expect(el.querySelectorAll('.inv-chip.error').length).toBe(1);

    // Incomplete blank paint -> warning state + error hints
    cubeStateService.clearCustomNetToBlank();
    fixture.detectChanges();

    expect(el.querySelector('.state-validator-card.is-warning')).not.toBeNull();
    expect(el.querySelector('.validator-errors-list')).not.toBeNull();

    // Scanner switch moves left viewport to 2D net
    cubeStateService.setViewMode('3d');
    fixture.componentInstance.showLeft2DNet();
    expect(cubeStateService.viewMode()).toBe('2d');
  });

  it('allows single-sticker editing after scanning completes and keeps scanner preview, 2D net, and validator synced', () => {
    const fixture = TestBed.createComponent(CustomCubeComponent);
    fixture.detectChanges();

    const scannerEl = fixture.nativeElement.querySelector('app-webcam-scanner') as HTMLElement;
    expect(scannerEl).not.toBeNull();

    // Complete scanning all 6 faces using the face-capture button -> valid cube
    const captureBtn = scannerEl.querySelector('.btn-capture-face') as HTMLButtonElement | null;
    expect(captureBtn).not.toBeNull();
    for (let i = 0; i < 6; i++) {
      captureBtn!.click();
      fixture.detectChanges();
    }

    expect(scannerEl.querySelector('.cam-complete-banner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.state-validator-card.is-ok')).not.toBeNull();

    // Edit a single sticker via the 3x3 preview button -> validator & customNet update immediately
    const editableCell = scannerEl.querySelector(
      '.preview-cell-btn:not(.is-center)',
    ) as HTMLButtonElement | null;
    expect(editableCell).not.toBeNull();
    editableCell!.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.state-validator-card.is-warning')).not.toBeNull();

    // Cycle the remaining 5 colors to restore the exact original sticker & return to valid state
    for (let i = 0; i < 5; i++) {
      editableCell!.click();
    }
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.state-validator-card.is-ok')).not.toBeNull();
  });
});
