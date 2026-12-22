import { TestBed } from '@angular/core/testing';
import { StabilizerInspectorComponent } from './stabilizer-inspector.component';

describe('StabilizerInspectorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StabilizerInspectorComponent],
    }).compileComponents();
  });

  it('classifies fixing vs moving generators via inspectPieceStabilizer and emits applyMove', () => {
    const fixture = TestBed.createComponent(StabilizerInspectorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('selectedPieceType', 'corner');
    fixture.componentRef.setInput('selectedPieceId', 0); // UFL
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('button.gen-btn').length).toBe(21);
    expect(el.querySelectorAll('button.gen-btn.is-fixed').length).toBeGreaterThan(0);
    expect(el.querySelectorAll('button.gen-btn.is-moved').length).toBeGreaterThan(0);

    const moves: string[] = [];
    comp.applyMove.subscribe((m) => moves.push(m));
    el.querySelector<HTMLButtonElement>('button.gen-btn')!.click();
    expect(moves).toEqual(['U']);

    // Switching to edge updates orbit size & formula
    fixture.componentRef.setInput('selectedPieceType', 'edge');
    fixture.componentRef.setInput('selectedPieceId', 0); // UF
    fixture.detectChanges();
    expect(comp.pieceName()).toBe('UF');
    expect(comp.orbitSize()).toBe(12);
  });
});
