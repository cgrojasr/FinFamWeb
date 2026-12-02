import { Routes } from '@angular/router';
import { Start as AdministrationStart } from './administration/start/start';
import { Start as HomeStart } from './home/start/start';
import { Start as MemberStart } from './member/start/start';

export const routes: Routes = [
  { path: '', component: HomeStart, pathMatch: 'full' },
  { path: 'admin', component: AdministrationStart },
  { path: 'usuario', component: MemberStart },
];
