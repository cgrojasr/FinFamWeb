import { Routes } from '@angular/router';
import { Start as AdministrationStart } from './administration/start/start';
import { Start as HomeStart } from './home/start/start';
import { Start as MemberStart } from './member/start/start';
import { GroupDetails } from './administration/group/details/details';

export const routes: Routes = [
  { path: '', component: HomeStart, pathMatch: 'full' },
  { path: 'admin', component: AdministrationStart },
  { path: 'admin/grupos-familiares/:id', component: GroupDetails },
  { path: 'usuario', component: MemberStart },
];
