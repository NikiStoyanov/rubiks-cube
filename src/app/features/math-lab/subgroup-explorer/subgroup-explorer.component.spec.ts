import { TestBed } from '@angular/core/testing';
import { SubgroupExplorerComponent } from './subgroup-explorer.component';

describe('SubgroupExplorerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubgroupExplorerComponent],
    }).compileComponents();
  });

  it('renders keyboard-accessible button cards for subgroups and emits subgroup & pattern events', () => {
    const fixture = TestBed.createComponent(SubgroupExplorerComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('activeSubgroupId', 'full');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const subgroupBtns = el.querySelectorAll<HTMLButtonElement>('button.subgroup-card');
    expect(subgroupBtns.length).toBe(5);
    expect(subgroupBtns[0].getAttribute('aria-pressed')).toBe('true');

    const selectedSubgroups: string[] = [];
    const appliedAlgos: string[] = [];
    comp.selectSubgroup.subscribe((id) => selectedSubgroups.push(id));
    comp.applyAlgorithm.subscribe((alg) => appliedAlgos.push(alg));

    subgroupBtns[1].click();
    expect(selectedSubgroups).toEqual(['two_gen']);

    const patternBtns = el.querySelectorAll<HTMLButtonElement>('button.pattern-btn');
    expect(patternBtns.length).toBe(7);
    patternBtns[0].click();
    expect(appliedAlgos.length).toBe(1);
    expect(appliedAlgos[0].length).toBeGreaterThan(0);
  });
});
