import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { IncomeService, RegisterIncomeRequest } from './income.service';

describe('IncomeService', () => {
  let service: IncomeService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(IncomeService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads financial instruments for the selected member', () => {
    const instruments = [
      {
        id: 'card-1',
        nombreMedio: 'Visa',
        tipo: 'TARJETA_CREDITO' as const,
        diaCierre: 21,
        estado: 'ACTIVO' as const,
      },
    ];

    service.getFinancialInstruments('member/1').subscribe((response) => {
      expect(response).toEqual(instruments);
    });

    const request = httpTestingController.expectOne(
      '/api/familiares/member%2F1/medios-financieros',
    );
    expect(request.request.method).toBe('GET');
    request.flush(instruments);
  });

  it('posts the income with the selected member id', () => {
    const income: RegisterIncomeRequest = {
      familiarId: 'member-1',
      medioFinancieroId: 'wallet-1',
      fechaIngreso: '2026-10-26',
      concepto: 'Sueldo',
      monto: 3500,
    };

    service.registerIncome(income).subscribe((response) => {
      expect(response.periodoFinanciero).toBe('202610');
    });

    const request = httpTestingController.expectOne('/api/ingresos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(income);
    request.flush({
      id: 'income-1',
      periodoFinanciero: '202610',
      mensaje: 'Ingreso registrado correctamente',
    });
  });
});
