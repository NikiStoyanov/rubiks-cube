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
      Boolean(validator!.compareDocumentPosition(scanner!) & Node.DOCUMENT_POSITION_FOLLOWING)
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
      1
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
});
