import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ViewContainerRef } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ExpenseRegister } from './expense-register';
import { ExpenseService } from '../services/expense.service';
import { MemberSessionService } from '../member-session.service';
import { MemberSession } from '../services/family-member.service';

describe('ExpenseRegister', () => {
  let component: ExpenseRegister;
  let fixture: ComponentFixture<ExpenseRegister>;
  let memberSessionService: MemberSessionService;
  let expenseService: {
    getFamilyMembers: ReturnType<typeof vi.fn>;
    registerExpense: ReturnType<typeof vi.fn>;
  };
  let modalRef: { close: ReturnType<typeof vi.fn>; dismiss: ReturnType<typeof vi.fn> };
  let toastr: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const instruments = [
    {
      id_miembro_medio: 1,
      medio_nombre: 'Yape',
      fecha_cierre: null,
    },
    {
      id_miembro_medio: 2,
      medio_nombre: 'Visa',
      fecha_cierre: 21,
    },
  ];
  const session: MemberSession = {
    id_familia_grupo: 1,
    familia_nombre: 'Familia',
    id_familia_miembro: 7,
    miembro_nombre: 'Ana',
    medios_financieros: instruments,
    integrantes: [
      { id_familia_miembro: 7, miembro_nombre: 'Ana García', participacion: 60 },
      { id_familia_miembro: 8, miembro_nombre: 'Juan García', participacion: 40 },
    ],
  };

  beforeEach(async () => {
    expenseService = {
      getFamilyMembers: vi.fn(),
      registerExpense: vi.fn(),
    };
    modalRef = { close: vi.fn(), dismiss: vi.fn() };
    toastr = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ExpenseRegister],
      providers: [
        { provide: ExpenseService, useValue: expenseService },
        { provide: NgbModal, useValue: { open: vi.fn().mockReturnValue(modalRef) } },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();

    memberSessionService = TestBed.inject(MemberSessionService);
    memberSessionService.setSession(session);
    fixture = TestBed.createComponent(ExpenseRegister);
    component = fixture.componentInstance;
    component.memberId = '7';
    component.familyGroupId = '1';
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => memberSessionService.clearSession());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads active financial instruments and uses the credit-card closing day to calculate the period', () => {
    component.openModal();
    component.expenseForm.patchValue({
      fechaGasto: '2026-10-24',
      medioFinancieroId: '2',
    });

    expect(component.financialInstruments).toEqual(instruments);
    expect(component.financialPeriod).toBe('202611');
    const view = fixture.componentRef.injector.get(ViewContainerRef)
      .createEmbeddedView(component.expenseModal);
    view.detectChanges();
    const form = view.rootNodes.find((node): node is HTMLFormElement => node instanceof HTMLFormElement);
    const options = Array.from(form!.querySelectorAll<HTMLOptionElement>('#expense-instrument option'));
    expect(options.map((option) => [option.value, option.textContent?.trim()])).toEqual([
      ['', 'Seleccione un medio financiero'],
      ['1', 'Yape'],
      ['2', 'Visa'],
    ]);
    view.destroy();

    component.expenseForm.patchValue({
      fechaGasto: '2026-12-24',
      medioFinancieroId: '1',
    });
    expect(component.financialPeriod).toBe('202612');
  });

  it('refuses to open if the session is missing or belongs to another group', () => {
    memberSessionService.clearSession();
    component.openModal();
    expect(toastr.error).toHaveBeenCalled();
    expect(component.modalRef).toBeNull();

    memberSessionService.setSession({ ...session, id_familia_grupo: 2 });
    component.openModal();
    expect(component.modalRef).toBeNull();
  });

  it('does not save if the session changes while the form is open', () => {
    component.openModal();
    component.expenseForm.patchValue({
      fechaGasto: '2026-10-26', medioFinancieroId: '1', categoria: 'Salud',
      concepto: 'Consulta', monto: 10,
    });
    memberSessionService.setSession({ ...session, id_familia_miembro: 8 });
    component.saveExpense();
    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(toastr.error).toHaveBeenCalled();
  });

  it('shows no instruments when the session list is empty', () => {
    memberSessionService.setSession({ ...session, medios_financieros: [] });
    component.openModal();
    const view = fixture.componentRef.injector.get(ViewContainerRef)
      .createEmbeddedView(component.expenseModal);
    view.detectChanges();
    const form = view.rootNodes.find((node): node is HTMLFormElement => node instanceof HTMLFormElement);
    expect(form!.textContent).toContain('No hay medios financieros asociados a tu usuario.');
    expect(form!.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    view.destroy();
  });

  it('requires a category before registering an expense', () => {
    component.openModal();
    component.expenseForm.patchValue({
      fechaGasto: '2026-10-26',
      medioFinancieroId: '1',
      concepto: 'Almuerzo',
      monto: 24.5,
    });

    component.saveExpense();

    expect(component.getFieldError('categoria')).toBe('La categoría es obligatoria');
    expect(expenseService.registerExpense).not.toHaveBeenCalled();
  });

  it('validates installment count and submits the number when installments are enabled', () => {
    expenseService.registerExpense.mockReturnValue(
      of({ id: 'expense-1', periodoFinanciero: '202610', mensaje: 'ok' }),
    );
    component.openModal();
    component.expenseForm.patchValue({
      fechaGasto: '2026-10-26',
      medioFinancieroId: '1',
      categoria: 'Tecnología',
      concepto: 'Laptop',
      monto: 1200,
      compraEnCuotas: true,
    });
    component.onInstallmentsChange();

    component.saveExpense();
    expect(component.getFieldError('cantidadCuotas')).toBe('La cantidad de cuotas es obligatoria');
    expect(expenseService.registerExpense).not.toHaveBeenCalled();

    component.expenseForm.controls['cantidadCuotas'].setValue(1.5);
    component.saveExpense();
    expect(component.getFieldError('cantidadCuotas')).toBe(
      'La cantidad de cuotas debe ser un entero mayor que cero',
    );
    expect(expenseService.registerExpense).not.toHaveBeenCalled();

    component.expenseForm.controls['cantidadCuotas'].setValue(12);
    component.saveExpense();

    expect(expenseService.registerExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        categoria: 'Tecnología',
        compraEnCuotas: true,
        cantidadCuotas: 12,
      }),
    );
  });

  it('clears the installment count when the purchase is not in installments', () => {
    component.expenseForm.controls['compraEnCuotas'].setValue(true);
    component.onInstallmentsChange();
    component.expenseForm.controls['cantidadCuotas'].setValue(12);

    component.expenseForm.controls['compraEnCuotas'].setValue(false);
    component.onInstallmentsChange();

    expect(component.expenseForm.controls['cantidadCuotas'].value).toBeNull();
    expect(component.expenseForm.controls['cantidadCuotas'].valid).toBe(true);
  });

  it('loads each member participation from the session and recalculates the total', () => {
    component.openModal();
    component.expenseForm.controls['tipoGasto'].setValue('FAMILIAR');
    component.onExpenseTypeChange();

    expect(expenseService.getFamilyMembers).not.toHaveBeenCalled();
    expect(component.activeFamilyMembers).toEqual(session.integrantes);
    expect(component.distribution.controls.map((control) => control.value)).toEqual([60, 40]);
    expect(component.totalParticipation).toBe(100);

    const view = fixture.componentRef.injector.get(ViewContainerRef)
      .createEmbeddedView(component.expenseModal);
    view.detectChanges();
    const form = view.rootNodes.find((node): node is HTMLFormElement => node instanceof HTMLFormElement);
    const names = Array.from(form!.querySelectorAll('tbody th')).map((element) => element.textContent?.trim());
    expect(names).toEqual(['Ana García', 'Juan García']);
    const percentages = Array.from(form!.querySelectorAll<HTMLInputElement>('.percentage-input'))
      .map((input) => input.value);
    expect(percentages).toEqual(['60', '40']);
    view.destroy();

    component.distribution.at(0).setValue(70);
    expect(component.totalParticipation).toBe(110);
  });

  it('keeps decimal and zero participations and rejects a session total different from 100%', () => {
    memberSessionService.setSession({
      ...session,
      integrantes: [
        { id_familia_miembro: 7, miembro_nombre: 'Ana', participacion: 25.75 },
        { id_familia_miembro: 8, miembro_nombre: 'Juan', participacion: 0 },
      ],
    });
    component.openModal();
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR', fechaGasto: '2026-10-24', medioFinancieroId: '1',
      categoria: 'Salud', concepto: 'Consulta', monto: 10,
    });
    component.onExpenseTypeChange();

    expect(component.distribution.controls.map((control) => control.value)).toEqual([25.75, 0]);
    expect(component.totalParticipation).toBe(25.75);
    component.saveExpense();
    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(component.distributionError).toBe(true);
  });

  it('shows an empty state and prevents saving when the session has no members', () => {
    memberSessionService.setSession({ ...session, integrantes: [] });
    component.openModal();
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR', fechaGasto: '2026-10-24', medioFinancieroId: '1',
      categoria: 'Salud', concepto: 'Consulta', monto: 10,
    });
    component.onExpenseTypeChange();
    const view = fixture.componentRef.injector.get(ViewContainerRef)
      .createEmbeddedView(component.expenseModal);
    view.detectChanges();
    const form = view.rootNodes.find((node): node is HTMLFormElement => node instanceof HTMLFormElement);
    expect(form!.textContent).toContain('No hay integrantes disponibles para distribuir el gasto.');
    component.saveExpense();
    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(component.distributionError).toBe(true);
    view.destroy();
  });

  it('reports an expired session when switching to family expenses', () => {
    component.openModal();
    memberSessionService.clearSession();
    component.expenseForm.controls['tipoGasto'].setValue('FAMILIAR');
    component.onExpenseTypeChange();

    expect(component.activeFamilyMembers).toEqual([]);
    expect(component.familyMembersError).toBe(true);
    expect(toastr.error).toHaveBeenCalled();
    expect(expenseService.getFamilyMembers).not.toHaveBeenCalled();
  });

  it('prevents saving if the session members change after distribution', () => {
    component.openModal();
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR', fechaGasto: '2026-10-24', medioFinancieroId: '1',
      categoria: 'Salud', concepto: 'Consulta', monto: 10,
    });
    component.onExpenseTypeChange();
    memberSessionService.setSession({ ...session, integrantes: session.integrantes.slice(0, 1) });
    component.saveExpense();

    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(component.activeFamilyMembers).toEqual([]);
    expect(toastr.error).toHaveBeenCalledWith(
      'La lista de integrantes cambió. Selecciona nuevamente el tipo de gasto.',
    );
  });

  it('rejects family distributions above or below exactly 100%', () => {
    component.openModal();
    component.expenseForm.controls['tipoGasto'].setValue('FAMILIAR');
    component.onExpenseTypeChange();
    component.distribution.at(0).setValue(60);
    component.distribution.at(1).setValue(60);
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR',
      fechaGasto: '2026-10-24',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      concepto: 'Supermercado',
      monto: 450,
    });

    component.saveExpense();

    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(component.distributionError).toBe(true);

    component.distribution.at(1).setValue(20);
    component.saveExpense();

    expect(expenseService.registerExpense).not.toHaveBeenCalled();
    expect(component.distributionError).toBe(true);
  });

  it('registers a family expense with its participant percentages when the total is 100%', () => {
    expenseService.registerExpense.mockReturnValue(
      of({ id: 'expense-1', periodoFinanciero: '202610', mensaje: 'ok' }),
    );
    component.openModal();
    component.expenseForm.controls['tipoGasto'].setValue('FAMILIAR');
    component.onExpenseTypeChange();
    component.distribution.at(0).setValue(70);
    component.distribution.at(1).setValue(30);
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR',
      fechaGasto: '2026-10-26',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      concepto: 'Supermercado',
      monto: 450,
      compraEnCuotas: true,
      cantidadCuotas: 12,
    });
    component.onInstallmentsChange();

    component.saveExpense();

    expect(expenseService.registerExpense).toHaveBeenCalledWith({
      familiarId: '7',
      tipoGasto: 'FAMILIAR',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      fechaGasto: '2026-10-26',
      concepto: 'Supermercado',
      monto: 450,
      compraEnCuotas: true,
      cantidadCuotas: 12,
      participantes: [
        { familiarId: '7', porcentaje: 70 },
        { familiarId: '8', porcentaje: 30 },
      ],
    });
    expect(toastr.success).toHaveBeenCalledWith('Gasto registrado correctamente');
    expect(modalRef.close).toHaveBeenCalled();
  });

  it('submits the session percentages when they are not edited', () => {
    expenseService.registerExpense.mockReturnValue(
      of({ id: 'expense-1', periodoFinanciero: '202610', mensaje: 'ok' }),
    );
    component.openModal();
    component.expenseForm.patchValue({
      tipoGasto: 'FAMILIAR', fechaGasto: '2026-10-24', medioFinancieroId: '1',
      categoria: 'Salud', concepto: 'Consulta', monto: 10,
    });
    component.onExpenseTypeChange();
    component.saveExpense();

    expect(expenseService.registerExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        participantes: [
          { familiarId: '7', porcentaje: 60 },
          { familiarId: '8', porcentaje: 40 },
        ],
      }),
    );
  });

  it('registers a personal expense for the current member and closes on success', () => {
    expenseService.registerExpense.mockReturnValue(
      of({ id: 'expense-1', periodoFinanciero: '202610', mensaje: 'ok' }),
    );
    component.openModal();
    component.expenseForm.patchValue({
      tipoGasto: 'PERSONAL',
      fechaGasto: '2026-10-26',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      concepto: '  Almuerzo  ',
      monto: 24.5,
    });

    component.saveExpense();

    expect(expenseService.registerExpense).toHaveBeenCalledWith({
      familiarId: '7',
      tipoGasto: 'PERSONAL',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      fechaGasto: '2026-10-26',
      concepto: 'Almuerzo',
      monto: 24.5,
      compraEnCuotas: false,
      participantes: [],
    });
    expect(toastr.success).toHaveBeenCalledWith('Gasto registrado correctamente');
    expect(modalRef.close).toHaveBeenCalled();
  });

  it('keeps the modal open when expense registration fails', () => {
    expenseService.registerExpense.mockReturnValue(throwError(() => new Error('offline')));
    component.openModal();
    component.expenseForm.patchValue({
      fechaGasto: '2026-10-26',
      medioFinancieroId: '1',
      categoria: 'Alimentación',
      concepto: 'Almuerzo',
      monto: 24.5,
    });

    component.saveExpense();

    expect(toastr.error).toHaveBeenCalledWith(
      'No se pudo registrar el gasto. Inténtalo nuevamente.',
    );
    expect(modalRef.close).not.toHaveBeenCalled();
  });
});
