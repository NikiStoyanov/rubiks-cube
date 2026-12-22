import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'home',
    loadComponent: () => import('./features/home/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'tutorial',
    title: 'tutorial',
    loadComponent: () =>
      import('./features/tutorial/cube-tutorial/cube-tutorial.component').then(
        (m) => m.CubeTutorialComponent,
      ),
  },
  {
    path: 'custom',
    title: 'custom',
    loadComponent: () =>
      import('./features/custom-cube/custom-cube/custom-cube.component').then(
        (m) => m.CustomCubeComponent,
      ),
  },
  {
    path: 'math',
    title: 'math',
    loadComponent: () =>
      import('./features/math-lab/math-concepts/math-concepts.component').then(
        (m) => m.MathConceptsComponent,
      ),
  },
  {
    path: 'validator',
    title: 'validator',
    loadComponent: () =>
      import('./features/orbit-validator/orbit-validator.component').then(
        (m) => m.OrbitValidatorComponent,
      ),
  },
  {
    path: 'solve',
    title: 'solve',
    loadComponent: () => import('./features/solve/solve.component').then((m) => m.SolveComponent),
  },
  {
    path: 'share',
    title: 'share',
    loadComponent: () => import('./features/share/share.component').then((m) => m.ShareComponent),
  },
  {
    path: 'settings',
    title: 'settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'shortcuts',
    title: 'shortcuts',
    loadComponent: () =>
      import('./features/shortcuts/shortcuts.component').then((m) => m.ShortcutsComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
