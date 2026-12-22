import { TestBed } from '@angular/core/testing';
import { OrbitVisualizerComponent } from './orbit-visualizer.component';

describe('OrbitVisualizerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrbitVisualizerComponent],
    }).compileComponents();
  });

  it('computes transitive and intransitive orbits and emits piece and subgroup selection events', () => {
    const fixture = TestBed.createComponent(OrbitVisualizerComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.isTransitive()).toBe(true);
    expect(comp.orbitData().orbitPositions.length).toBe(8);

    const selectedPieces: { type: 'corner' | 'edge'; id: number }[] = [];
    const selectedSubgroups: string[] = [];
    comp.selectPiece.subscribe((p) => selectedPieces.push(p));
    comp.selectSubgroup.subscribe((s) => selectedSubgroups.push(s));

    const el = fixture.nativeElement as HTMLElement;
    const typeBtns = el.querySelectorAll<HTMLButtonElement>('.type-toggle-btn');
    typeBtns[1].click();
    expect(selectedPieces).toEqual([{ type: 'edge', id: 0 }]);

    const pieceBtns = el.querySelectorAll<HTMLButtonElement>('.piece-btn');
    pieceBtns[2].click();
    expect(selectedPieces[1]).toEqual({ type: 'corner', id: 2 });

    const selectEl = el.querySelector<HTMLSelectElement>('#orbit-subgroup-select')!;
    selectEl.value = 'klein4';
    selectEl.dispatchEvent(new Event('change'));
    expect(selectedSubgroups).toEqual(['klein4']);

    fixture.componentRef.setInput('activeSubgroupId', 'klein4');
    fixture.detectChanges();
    expect(comp.isTransitive()).toBe(false);
    expect(el.querySelector('.transitivity-badge.is-intransitive')).not.toBeNull();
  });
});
