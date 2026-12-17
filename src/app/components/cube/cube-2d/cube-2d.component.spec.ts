import { TestBed } from '@angular/core/testing';
import { Cube2DComponent } from './cube-2d.component';
import { RubikGroupAlgebra } from '../../../math/group-algebra';

describe('Cube2DComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cube2DComponent],
    }).compileComponents();
  });

  it('emits stickerPaint with face/row/col and hides face rotation buttons in paint mode', () => {
    const fixture = TestBed.createComponent(Cube2DComponent);
    const component = fixture.componentInstance;

    const net = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState());
    fixture.componentRef.setInput('net', net);
    fixture.componentRef.setInput('isPaintMode', true);
    fixture.componentRef.setInput('showHighlights', false);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.net-stage.paint-mode')).not.toBeNull();
    expect(el.querySelectorAll('.face-actions').length).toBe(0);

    const emitted: { face: string; row: number; col: number }[] = [];
    component.stickerPaint.subscribe((ev) => emitted.push(ev));

    const firstFaceStickers = el.querySelectorAll('.face-U .sticker-btn');
    expect(firstFaceStickers.length).toBe(9);
    (firstFaceStickers[0] as HTMLButtonElement).click();

    expect(emitted).toEqual([{ face: 'U', row: 0, col: 0 }]);
  }, 15000);
});
