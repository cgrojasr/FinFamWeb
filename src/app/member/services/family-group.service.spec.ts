import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { FamilyGroupService } from './family-group.service';

describe('FamilyGroupService', () => {
  let service: FamilyGroupService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FamilyGroupService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('loads active family groups from the API', () => {
    const groups = [{ id_familia_grupo: 1, nombre: 'Familia García', cantidad: 3 }];

    service.getActiveFamilyGroups().subscribe((response) => {
      expect(response).toEqual(groups);
    });

    const request = httpTestingController.expectOne('/api/FamiliaGrupo/listar_activos');
    expect(request.request.method).toBe('GET');
    request.flush(groups);
  });
});
