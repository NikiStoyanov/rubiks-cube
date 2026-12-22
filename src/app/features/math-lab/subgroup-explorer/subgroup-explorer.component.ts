import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { MathViewComponent } from '../../../shared/components/math-view/math-view.component';
import { ALGORITHM_PRESETS, SUBGROUP_PRESETS } from '../data/math-presets.data';
import { type SubgroupId } from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-subgroup-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent],
  templateUrl: './subgroup-explorer.component.html',
  styleUrl: './subgroup-explorer.component.css',
})
export class SubgroupExplorerComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;

  readonly activeSubgroupId = input<SubgroupId>('full');
  readonly isAnimating = input<boolean>(false);

  readonly selectSubgroup = output<SubgroupId>();
  readonly applyAlgorithm = output<string>();

  readonly subgroupPresets = SUBGROUP_PRESETS;
  readonly algorithmPresets = ALGORITHM_PRESETS;
}
