import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Start } from './start';
import { MemberSessionService } from '../member-session.service';
import { IncomeService } from '../services/income.service';
import { ExpenseService } from '../services/expense.service';

describe('Start', () => {
  let component: Start;
  let fixture: ComponentFixture<Start>;
  let memberSessionService: Partial<MemberSessionService>;
  let router: Partial<Router>;
  let incomeService: { getFinancialInstruments: ReturnType<typeof vi.fn> };
  let expenseService: { getFamilyMembers: ReturnType<typeof vi.fn> };
  let modalService: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    memberSessionService = {
      getSelection: vi.fn().mockReturnValue({
        familyGroupId: '1',
        familyGroupName: 'Familia García',
        memberId: '7',
        memberName: 'Ana García',
      }),
      getSession: vi.fn().mockReturnValue({
        id_familia_grupo: 1,
        id_familia_miembro: 7,
        medios_financieros: [],
      }),
    };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    incomeService = { getFinancialInstruments: vi.fn().mockReturnValue(of([])) };
    expenseService = { getFamilyMembers: vi.fn().mockReturnValue(of([])) };
    modalService = {
      open: vi.fn().mockReturnValue({ close: vi.fn(), dismiss: vi.fn() }),
    };

    await TestBed.configureTestingModule({
      imports: [Start],
      providers: [
        { provide: MemberSessionService, useValue: memberSessionService },
        { provide: Router, useValue: router },
        { provide: IncomeService, useValue: incomeService },
        { provide: ExpenseService, useValue: expenseService },
        { provide: NgbModal, useValue: modalService },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Start);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the signed-in member and all four financial features', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Ana García');
    expect(element.querySelector('.family-name')?.textContent).toContain('Familia García');
    expect(
      Array.from(element.querySelectorAll('.feature-card .card-title')).map((title) =>
        title.textContent?.trim(),
      ),
    ).toEqual(['Registrar Ingreso', 'Registrar Gastos', 'Resumen General', 'Dashboard']);
  });

  it('opens the income form from the register-income card', () => {
    const button = fixture.nativeElement.querySelector('.feature-card button') as HTMLButtonElement;

    button.click();

    expect(modalService.open).toHaveBeenCalled();
    expect(incomeService.getFinancialInstruments).not.toHaveBeenCalled();
  });

  it('opens the expense form from the register-expenses card', () => {
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('.feature-card button'),
    ) as HTMLButtonElement[];

    buttons[1].click();

    expect(modalService.open).toHaveBeenCalled();
    expect(incomeService.getFinancialInstruments).not.toHaveBeenCalled();
  });

  it('returns to login when there is no member selection in the session', async () => {
    (memberSessionService.getSelection as ReturnType<typeof vi.fn>).mockReturnValue(null);
    const freshFixture = TestBed.createComponent(Start);
    freshFixture.detectChanges();
    await freshFixture.whenStable();

    expect(router.navigate).toHaveBeenCalledWith(['/usuario']);
  });
});
