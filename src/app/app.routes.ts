import { Routes } from '@angular/router';
import { ChangesViewComponent } from './Components/changes/changes-view/changes-view';
import { RepositoriesViewComponent } from './Components/repositories/repositories-view';
import { BranchesViewComponent } from './Components/branches/branches-view';
import { SettingsViewComponent } from './Components/settings/settings-view';
import { ConflictResolverViewComponent } from './Components/conflicts/conflict-resolver-view';

export const routes: Routes = [
  { path: '', redirectTo: 'changes', pathMatch: 'full' },
  { path: 'changes', component: ChangesViewComponent },
  { path: 'repositories', component: RepositoriesViewComponent },
  { path: 'branches', component: BranchesViewComponent },
  { path: 'conflicts', component: ConflictResolverViewComponent },
  { path: 'settings', component: SettingsViewComponent },
];
