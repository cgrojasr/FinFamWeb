import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ExpenseService } from './expense.service';

describe('ExpenseService', () => {
  let service: ExpenseService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ExpenseService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads family members for the selected group', () => {
    service.getFamilyMembers('group/1').subscribe((members) => {
      expect(members).toEqual([]);
    });

    const request = httpTestingController.expectOne('/api/grupos-familiares/group%2F1/integrantes');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('posts the expense and participant distribution', () => {
    const expense = {
      familiarId: 'member-1',
      tipoGasto: 'FAMILIAR' as const,
      medioFinancieroId: 'card-1',
      categoria: 'Alimentación',
      fechaGasto: '2026-10-24',
      concepto: 'Supermercado',
      monto: 450,
      compraEnCuotas: true,
      cantidadCuotas: 12,
      participantes: [
        { familiarId: 'member-1', porcentaje: 50 },
        { familiarId: 'member-2', porcentaje: 50 },
      ],
    };

    service.registerExpense(expense).subscribe((response) => {
      expect(response.id).toBe('expense-1');
    });

    const request = httpTestingController.expectOne('/api/gastos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(expense);
    request.flush({ id: 'expense-1', periodoFinanciero: '202611', mensaje: 'ok' });
  });
});
