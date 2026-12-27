import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { Login } from './login';
import { MemberSessionService } from '../member-session.service';
import { CookieService } from 'ngx-cookie-service';
import { MemberSession } from '../services/family-member.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let memberSessionService: MemberSessionService;
  let cookies: CookieService;
  let router: Partial<Router>;
  let http: HttpTestingController;
  const familyMember = { id: '7', fullName: 'Ana (Madre)' };
  const session: MemberSession = {
    id_familia_grupo: 1,
    familia_nombre: 'Familia García',
    id_familia_miembro: 7,
    miembro_nombre: 'Ana García',
    medios_financieros: [{ id_miembro_medio: 5, medio_nombre: 'Visa', fecha_cierre: null }],
    integrantes: [{ id_familia_miembro: 7, miembro_nombre: 'Ana García', participacion: 100 }],
  };

  beforeEach(async () => {
    router = { navigate: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    memberSessionService = TestBed.inject(MemberSessionService);
    cookies = TestBed.inject(CookieService);
    memberSessionService.clearSession();
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const request = http.expectOne('/api/FamiliaGrupo/listar_activos');
    expect(request.request.method).toBe('GET');
    request.flush([
      { id_familia_grupo: 1, nombre: 'Familia García', cantidad: 3 },
      { id_familia_grupo: 42, nombre: 'Familia API', cantidad: 0 },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    memberSessionService.clearSession();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the groups and member counts returned by the API', () => {
    expect(component.familyGroups).toEqual([
      { id: '1', name: 'Familia García', status: 'Activo', memberCount: 3 },
      { id: '42', name: 'Familia API', status: 'Activo', memberCount: 0 },
    ]);
    const cards = fixture.nativeElement.querySelectorAll('.family-card') as NodeListOf<HTMLElement>;
    expect(cards[0].textContent).toContain('Familia García');
    expect(cards[0].textContent).toContain('3 integrantes');
    expect(cards[1].textContent).toContain('Familia API');
    http.expectNone((req) => req.url === '/api/FamiliaMiembro/listarporgrupo');
  });

  it('shows a loading state followed by an empty state when no groups are returned', () => {
    const emptyFixture = TestBed.createComponent(Login);
    emptyFixture.detectChanges();
    expect(emptyFixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Cargando grupos familiares');
    http.expectOne('/api/FamiliaGrupo/listar_activos').flush([]);
    emptyFixture.detectChanges();
    expect(emptyFixture.nativeElement.textContent).toContain('No hay grupos familiares activos disponibles.');
  });

  it('shows an error instead of an empty-list message when the request fails', () => {
    const errorFixture = TestBed.createComponent(Login);
    errorFixture.detectChanges();
    http.expectOne('/api/FamiliaGrupo/listar_activos').flush(
      { mensaje: 'Error' },
      { status: 500, statusText: 'Server Error' },
    );
    errorFixture.detectChanges();
    expect(errorFixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudieron cargar los grupos familiares');
    expect(errorFixture.nativeElement.textContent).not.toContain('No hay grupos familiares activos disponibles.');
  });

  it('loads the selected group members and enables entry only after selecting one', () => {
    const familyCard = fixture.nativeElement.querySelector(
      '.family-card button',
    ) as HTMLButtonElement;
    familyCard.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cargando integrantes...');
    const request = http.expectOne(
      (req) => req.url === '/api/FamiliaMiembro/listarporgrupo' &&
        req.params.get('id_familia_grupo') === '1',
    );
    request.flush([{ id_familia_miembro: 7, nombre: 'Ana (Madre)' }]);
    fixture.detectChanges();

    expect(component.members).toEqual([familyMember]);
    expect(fixture.nativeElement.querySelector('.member-option')?.textContent).toContain('Ana (Madre)');
    const enterButton = fixture.nativeElement.querySelector('.enter-button') as HTMLButtonElement;
    expect(enterButton.disabled).toBe(true);

    (fixture.nativeElement.querySelector('.member-option input') as HTMLInputElement).click();
    fixture.detectChanges();
    expect(enterButton.disabled).toBe(true);
    const sessionRequest = http.expectOne('/api/FamiliaMiembro/sesion');
    expect(sessionRequest.request.body).toEqual({ id_familia_grupo: 1, id_familia_miembro: 7 });
    sessionRequest.flush(session);
    fixture.detectChanges();
    expect(enterButton.disabled).toBe(false);
  });

  it('persists the selected family member and navigates to the member home', async () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne(
      (req) => req.url === '/api/FamiliaMiembro/listarporgrupo' &&
        req.params.get('id_familia_grupo') === '1',
    ).flush([{ id_familia_miembro: 7, nombre: 'Ana (Madre)' }]);
    component.selectMember(familyMember.id);
    http.expectOne('/api/FamiliaMiembro/sesion').flush(session);
    await component.enter();

    expect(JSON.parse(cookies.get('sesion')!)).toEqual(session);
    expect(memberSessionService.getSelection()?.memberName).toBe('Ana García');
    expect(router.navigate).toHaveBeenCalledWith(['/usuario/inicio']);
  });

  it('does not enter or retain a session when the session request fails', async () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo')
      .flush([{ id_familia_miembro: 7, nombre: 'Ana (Madre)' }]);
    component.selectMember('7');
    http.expectOne('/api/FamiliaMiembro/sesion')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    await component.enter();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudo obtener la sesión');
    expect(cookies.check('sesion')).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
    expect((fixture.nativeElement.querySelector('.enter-button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('ignores a session response from a previously selected member', () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo').flush([
      { id_familia_miembro: 7, nombre: 'Ana' },
      { id_familia_miembro: 8, nombre: 'Luis' },
    ]);
    component.selectMember('7');
    const first = http.expectOne('/api/FamiliaMiembro/sesion');
    component.selectMember('8');
    const second = http.expectOne('/api/FamiliaMiembro/sesion');
    second.flush({ ...session, id_familia_miembro: 8, miembro_nombre: 'Luis' });
    first.flush(session);

    expect(JSON.parse(cookies.get('sesion')!).id_familia_miembro).toBe(8);
    expect(component.selectedMemberId).toBe('8');
  });

  it('rejects a session response for a different member', () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo')
      .flush([{ id_familia_miembro: 7, nombre: 'Ana' }]);
    component.selectMember('7');
    http.expectOne('/api/FamiliaMiembro/sesion')
      .flush({ ...session, id_familia_miembro: 8 });
    fixture.detectChanges();

    expect(cookies.check('sesion')).toBe(false);
    expect(component.isSessionReady).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('La sesión no corresponde al integrante seleccionado');
  });

  it('reports an oversized session without allowing entry', () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo')
      .flush([{ id_familia_miembro: 7, nombre: 'Ana' }]);
    component.selectMember('7');
    http.expectOne('/api/FamiliaMiembro/sesion')
      .flush({ ...session, familia_nombre: 'x'.repeat(4096) });
    fixture.detectChanges();

    expect(cookies.check('sesion')).toBe(false);
    expect(component.isSessionReady).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('excede el tamaño permitido');
  });

  it('does not save a pending session after selecting a different group', () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo')
      .flush([{ id_familia_miembro: 7, nombre: 'Ana' }]);
    component.selectMember('7');
    const pendingSession = http.expectOne('/api/FamiliaMiembro/sesion');
    component.selectGroup(component.familyGroups[1]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo').flush([]);
    pendingSession.flush(session);

    expect(cookies.check('sesion')).toBe(false);
    expect(component.isSessionReady).toBe(false);
  });

  it('shows an empty state when the selected group has no members', () => {
    component.selectGroup(component.familyGroups[1]);
    http.expectOne(
      (req) => req.url === '/api/FamiliaMiembro/listarporgrupo' &&
        req.params.get('id_familia_grupo') === '42',
    ).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Este grupo no tiene integrantes disponibles.');
  });

  it('shows an error instead of an empty state when loading members fails', () => {
    component.selectGroup(component.familyGroups[0]);
    http.expectOne((req) => req.url === '/api/FamiliaMiembro/listarporgrupo')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudieron cargar los integrantes');
    expect(fixture.nativeElement.textContent).not.toContain('Este grupo no tiene integrantes disponibles.');
  });

  it('ignores a previous group response after choosing a different group', () => {
    component.selectGroup(component.familyGroups[0]);
    const first = http.expectOne((req) => req.params.get('id_familia_grupo') === '1');
    component.selectGroup(component.familyGroups[1]);
    const second = http.expectOne((req) => req.params.get('id_familia_grupo') === '42');

    second.flush([{ id_familia_miembro: 9, nombre: 'Luis (Hijo)' }]);
    first.flush([{ id_familia_miembro: 7, nombre: 'Ana (Madre)' }]);
    fixture.detectChanges();

    expect(component.members).toEqual([{ id: '9', fullName: 'Luis (Hijo)' }]);
    expect(fixture.nativeElement.querySelector('.selected-family')?.textContent).toContain('Familia API');
  });
});
