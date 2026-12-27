import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MemberSelection, MemberSessionService } from '../member-session.service';
import { IncomeRegister } from '../income-register/income-register';
import { ExpenseRegister } from '../expense-register/expense-register';

interface MemberFeature {
  name: string;
  description: string;
  icon: string;
  action?: 'income' | 'expense';
}

@Component({
  imports: [CommonModule, IncomeRegister, ExpenseRegister],
  selector: 'app-member-start',
  styleUrl: './start.css',
  templateUrl: './start.html',
})
export class Start implements OnInit {
  @ViewChild(IncomeRegister) incomeRegister?: IncomeRegister;
  @ViewChild(ExpenseRegister) expenseRegister?: ExpenseRegister;

  selection: MemberSelection | null = null;

  readonly features: MemberFeature[] = [
    {
      name: 'Registrar Ingreso',
      description: 'Registra los ingresos de manera rápida y sencilla.',
      icon: '+',
      action: 'income',
    },
    {
      name: 'Registrar Gastos',
      description: 'Registra y organiza los gastos del grupo familiar.',
      icon: '-',
      action: 'expense',
    },
    {
      name: 'Resumen General',
      description: 'Consulta la situación financiera de tu familia.',
      icon: 'R',
    },
    {
      name: 'Dashboard',
      description: 'Explora la analítica financiera y sus tendencias.',
      icon: 'D',
    },
  ];

  constructor(
    private memberSessionService: MemberSessionService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.selection = this.memberSessionService.getSelection();
    if (!this.selection) {
      void this.router.navigate(['/usuario']);
    }
  }

  openIncomeRegistration(): void {
    this.incomeRegister?.openModal();
  }

  openExpenseRegistration(): void {
    this.expenseRegister?.openModal();
  }
}
