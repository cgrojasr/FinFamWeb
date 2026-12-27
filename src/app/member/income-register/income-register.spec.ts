import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ViewContainerRef } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { IncomeRegister } from './income-register';
import { IncomeService } from '../services/income.service';
import { MemberSessionService } from '../member-session.service';
import { MemberSession } from '../services/family-member.service';

describe('IncomeRegister', () => {
  let component: IncomeRegister;
  let fixture: ComponentFixture<IncomeRegister>;
  let incomeService: {
    getFinancialInstruments: ReturnType<typeof vi.fn>;
    registerIncome: ReturnType<typeof vi.fn>;
  };
  let modalRef: { close: ReturnType<typeof vi.fn>; dismiss: ReturnType<typeof vi.fn> };
  let toastr: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let memberSessionService: MemberSessionService;
  const session: MemberSession = {
    id_familia_grupo: 1,
    familia_nombre: 'Familia',
    id_familia_miembro: 7,
    miembro_nombre: 'Ana',
    medios_financieros: [
      { id_miembro_medio: 1, medio_nombre: 'Yape', fecha_cierre: null },
      { id_miembro_medio: 2, medio_nombre: 'Visa', fecha_cierre: 21 },
    ],
    integrantes: [],
  };

  beforeEach(async () => {
    incomeService = {
      getFinancialInstruments: vi.fn().mockReturnValue(of([])),
      registerIncome: vi.fn(),
    };
    modalRef = { close: vi.fn(), dismiss: vi.fn() };
    toastr = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [IncomeRegister],
      providers: [
        { provide: IncomeService, useValue: incomeService },
        { provide: NgbModal, useValue: { open: vi.fn().mockReturnValue(modalRef) } },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();

    memberSessionService = TestBed.inject(MemberSessionService);
    memberSessionService.setSession(session);
    fixture = TestBed.createComponent(IncomeRegister);
    component = fixture.componentInstance;
    component.memberId = '7';
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => memberSessionService.clearSession());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads instruments from the member session when opening', () => {
    component.openModal();

    expect(incomeService.getFinancialInstruments).not.toHaveBeenCalled();
    expect(component.financialInstruments).toEqual(session.medios_financieros);
    const view = fixture.componentRef.injector.get(ViewContainerRef)
      .createEmbeddedView(component.incomeModal);
    view.detectChanges();
    const form = view.rootNodes.find((node): node is HTMLFormElement => node instanceof HTMLFormElement);
    const options = Array.from(form!.querySelectorAll<HTMLOptionElement>('#income-instrument option'));
    expect(options.map((option) => [option.value, option.textContent?.trim()])).toEqual([
      ['', 'Seleccione un medio financiero'],
      ['1', 'Yape'],
      ['2', 'Visa'],
    ]);
    view.destroy();
  });

  it('refuses to open if the session is missing or belongs to another member', () => {
    memberSessionService.clearSession();
    component.openModal();
    expect(toastr.error).toHaveBeenCalled();
    expect(component.modalRef).toBeNull();

    memberSessionService.setSession({ ...session, id_familia_miembro: 8 });
    component.openModal();
    expect(component.modalRef).toBeNull();
  });

  it('does not save if the session expires while the form is open', () => {
    component.openModal();
    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26', medioFinancieroId: '1', concepto: 'Sueldo', monto: 10,
    });
    memberSessionService.clearSession();
    component.saveIncome();
    expect(incomeService.registerIncome).not.toHaveBeenCalled();
    expect(toastr.error).toHaveBeenCalled();
  });

  it('does not save an instrument removed from the current session', () => {
    component.openModal();
    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26', medioFinancieroId: '1', concepto: 'Sueldo', monto: 10,
    });
    memberSessionService.setSession({ ...session, medios_financieros: [] });
    component.saveIncome();
    expect(incomeService.registerIncome).not.toHaveBeenCalled();
    expect(component.incomeForm.controls['medioFinancieroId'].hasError('unavailable')).toBe(true);
  });

  it('calculates the period from the date for a wallet and from the credit card closing day', () => {
    component.openModal();
    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26',
      medioFinancieroId: '1',
    });
    expect(component.financialPeriod).toBe('202610');

    component.incomeForm.patchValue({ medioFinancieroId: '2' });
    expect(component.financialPeriod).toBe('202611');

    component.incomeForm.patchValue({ fechaIngreso: '2026-10-21' });
    expect(component.financialPeriod).toBe('202610');
    component.incomeForm.patchValue({ fechaIngreso: '2026-12-24' });
    expect(component.financialPeriod).toBe('202701');
  });

  it('validates required fields and rejects an amount of zero', () => {
    component.saveIncome();

    expect(component.getFieldError('monto')).toBe('El monto es obligatorio');
    expect(component.getFieldError('concepto')).toBe('El concepto es obligatorio');
    expect(incomeService.registerIncome).not.toHaveBeenCalled();

    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26',
      medioFinancieroId: '1',
      concepto: 'Sueldo',
      monto: 0,
    });
    component.saveIncome();

    expect(component.getFieldError('monto')).toBe('El monto debe ser mayor a cero');
    expect(incomeService.registerIncome).not.toHaveBeenCalled();
  });

  it('registers the income for the current member and closes after success', () => {
    incomeService.registerIncome.mockReturnValue(
      of({
        id: 'income-1',
        periodoFinanciero: '202610',
        mensaje: 'Ingreso registrado correctamente',
      }),
    );
    component.openModal();
    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26',
      medioFinancieroId: '1',
      concepto: '  Sueldo Octubre  ',
      monto: 3500,
    });

    component.saveIncome();

    expect(incomeService.registerIncome).toHaveBeenCalledWith({
      familiarId: '7',
      medioFinancieroId: '1',
      fechaIngreso: '2026-10-26',
      concepto: 'Sueldo Octubre',
      monto: 3500,
    });
    expect(toastr.success).toHaveBeenCalledWith('Ingreso registrado correctamente');
    expect(modalRef.close).toHaveBeenCalled();
  });

  it('shows an error and keeps the modal open when registration fails', () => {
    incomeService.registerIncome.mockReturnValue(throwError(() => new Error('offline')));
    component.openModal();
    component.incomeForm.patchValue({
      fechaIngreso: '2026-10-26',
      medioFinancieroId: '1',
      concepto: 'Sueldo',
      monto: 3500,
    });

    component.saveIncome();

    expect(toastr.error).toHaveBeenCalledWith(
      'No se pudo registrar el ingreso. Inténtalo nuevamente.',
    );
    expect(modalRef.close).not.toHaveBeenCalled();
  });
});
