import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';
import { FACE_COLORS } from '../../../core/math/group-algebra';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders landing hero with single h1, stats, vivid cube SVG, and visual move guide', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('section.hero-card')).toBeTruthy();
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelectorAll('h2').length).toBe(2);
    expect(el.querySelectorAll('h3').length).toBe(3);
    expect(el.querySelector('a.hero-cta-primary')?.getAttribute('href')).toBe('/tutorial');
    expect(el.querySelector('a.hero-cta-secondary')?.getAttribute('href')).toBe('/custom');
    expect(el.querySelectorAll('.stat-item').length).toBe(3);

    const heroSvg = el.querySelector('.hero-visual-panel svg');
    expect(heroSvg).toBeTruthy();
    const fills = new Set(
      Array.from(heroSvg!.querySelectorAll('polygon')).map((p) => p.getAttribute('fill')),
    );
    for (const faceColor of Object.values(FACE_COLORS)) {
      expect(fills.has(faceColor)).toBe(true);
    }

    expect(el.querySelector('app-cube-moves-guide')).toBeTruthy();
    expect(el.querySelectorAll('button.move-preview-card').length).toBe(24);
    fixture.destroy();
  });
});
