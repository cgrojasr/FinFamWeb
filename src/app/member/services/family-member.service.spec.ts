import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FamilyMemberService } from './family-member.service';

describe('FamilyMemberService', () => {
  let service: FamilyMemberService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FamilyMemberService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('requests the members of the selected group', () => {
    const members = [{ id_familia_miembro: 7, nombre: 'Ana (Madre)' }];
    service.getFamilyMembers('42').subscribe((response) => expect(response).toEqual(members));

    const request = http.expectOne(
      (req) => req.url === '/api/FamiliaMiembro/listarporgrupo' &&
        req.params.get('id_familia_grupo') === '42',
    );
    expect(request.request.method).toBe('GET');
    request.flush(members);
  });

  it('posts the selected group and member to obtain their session', () => {
    const session = {
      id_familia_grupo: 42,
      familia_nombre: 'Familia API',
      id_familia_miembro: 7,
      miembro_nombre: 'Ana',
      medios_financieros: [],
      integrantes: [],
    };
    service.getSession(42, 7).subscribe((response) => expect(response).toEqual(session));

    const request = http.expectOne('/api/FamiliaMiembro/sesion');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ id_familia_grupo: 42, id_familia_miembro: 7 });
    request.flush(session);
  });
});
