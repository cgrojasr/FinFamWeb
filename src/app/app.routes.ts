import { Routes } from '@angular/router';
import { Start as AdministrationStart } from './administration/start/start';
import { Start as HomeStart } from './home/start/start';
import { Start as MemberStart } from './member/start/start';
import { Login as MemberLogin } from './member/login/login';
import { GroupDetails } from './administration/group/details/details';

export const routes: Routes = [
  { path: '', component: HomeStart, pathMatch: 'full' },
  { path: 'admin', component: AdministrationStart },
  { path: 'admin/grupos-familiares/:id', component: GroupDetails },
  { path: 'usuario', component: MemberLogin },
  { path: 'usuario/inicio', component: MemberStart },
];
