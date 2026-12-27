import { CommonModule } from '@angular/common';
import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ExpenseService } from '../services/expense.service';
import { MemberSessionService } from '../member-session.service';
import type { MemberSession } from '../services/family-member.service';

type ExpenseType = 'PERSONAL' | 'FAMILIAR';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-expense-register',
  styleUrl: './expense-register.css',
  templateUrl: './expense-register.html',
})
export class ExpenseRegister {
  @Input({ required: true }) memberId = '';
  @Input({ required: true }) familyGroupId = '';
  @ViewChild('expenseModal') expenseModal!: TemplateRef<unknown>;

  readonly expenseForm: FormGroup;
  readonly expenseCategories = [
    'Alimentación',
    'Transporte',
    'Vivienda',
    'Educación',
    'Salud',
    'Entretenimiento',
    'Servicios Básicos',
    'Mascotas',
    'Tecnología',
    'Vestimenta',
    'Deudas',
    'Ahorro e Inversión',
    'Otros',
  ];

  financialInstruments: MemberSession['medios_financieros'] = [];
  activeFamilyMembers: MemberSession['integrantes'] = [];
  familyMembersError = false;
  isSaving = false;
  submitted = false;
  modalRef: NgbModalRef | null = null;
  distributionError = false;

  constructor(
    private formBuilder: FormBuilder,
    private modalService: NgbModal,
    private memberSessionService: MemberSessionService,
    private expenseService: ExpenseService,
    private toastr: ToastrService,
  ) {
    this.expenseForm = this.formBuilder.group({
      tipoGasto: ['PERSONAL' as ExpenseType, Validators.required],
      fechaGasto: [this.getTodayDate(), Validators.required],
      medioFinancieroId: ['', Validators.required],
      categoria: ['', Validators.required],
      concepto: ['', [Validators.required, Validators.pattern(/\S/)]],
      monto: [null as number | null, [Validators.required, Validators.min(0.01)]],
      compraEnCuotas: [false],
      cantidadCuotas: [null as number | null],
      distribucion: this.formBuilder.array<FormControl<number>>([]),
    });
  }

  get distribution(): FormArray<FormControl<number>> {
    return this.expenseForm.controls['distribucion'] as FormArray<FormControl<number>>;
  }

  openModal(): void {
    if (!this.memberId || !this.familyGroupId) {
      this.toastr.error('No se pudo identificar al integrante o al grupo familiar.');
      return;
    }

    const session = this.memberSessionService.getSession();
    if (
      !session ||
      String(session.id_familia_miembro) !== this.memberId ||
      String(session.id_familia_grupo) !== this.familyGroupId
    ) {
      this.financialInstruments = [];
      this.toastr.error('La sesión no está disponible o no corresponde al integrante. Ingresa nuevamente.');
      return;
    }

    this.expenseForm.reset({
      tipoGasto: 'PERSONAL',
      fechaGasto: this.getTodayDate(),
      medioFinancieroId: '',
      categoria: '',
      concepto: '',
      monto: null,
      compraEnCuotas: false,
      cantidadCuotas: null,
    });
    this.distribution.clear();
    this.financialInstruments = session.medios_financieros;
    this.activeFamilyMembers = [];
    this.familyMembersError = false;
    this.submitted = false;
    this.distributionError = false;
    this.modalRef = this.modalService.open(this.expenseModal, {
      size: 'lg',
      backdrop: true,
      keyboard: true,
    });

  }

  closeModal(): void {
    this.modalRef?.dismiss();
    this.modalRef = null;
  }

  onInstallmentsChange(): void {
    const installmentsControl = this.expenseForm.controls['cantidadCuotas'];
    if (this.expenseForm.controls['compraEnCuotas'].value) {
      installmentsControl.setValidators([
        Validators.required,
        Validators.min(1),
        Validators.pattern(/^\d+$/),
      ]);
    } else {
      installmentsControl.clearValidators();
      installmentsControl.setValue(null);
    }
    installmentsControl.updateValueAndValidity();
  }

  onExpenseTypeChange(): void {
    this.distribution.clear();
    this.distributionError = false;
    this.familyMembersError = false;
    if (this.expenseForm.controls['tipoGasto'].value !== 'FAMILIAR') {
      return;
    }

    const session = this.memberSessionService.getSession();
    if (
      !session ||
      String(session.id_familia_miembro) !== this.memberId ||
      String(session.id_familia_grupo) !== this.familyGroupId
    ) {
      this.activeFamilyMembers = [];
      this.familyMembersError = true;
      this.toastr.error('La sesión no está disponible o no corresponde al integrante. Ingresa nuevamente.');
      return;
    }

    this.activeFamilyMembers = session.integrantes;
    this.setSessionDistribution();
  }

  saveExpense(): void {
    this.submitted = true;
    this.distributionError = false;
    this.expenseForm.markAllAsTouched();

    if (this.isSaving) {
      return;
    }

    const formValue = this.expenseForm.getRawValue();
    const isFamilyExpense = formValue.tipoGasto === 'FAMILIAR';
    if (isFamilyExpense && (this.distribution.invalid || this.totalParticipation !== 100)) {
      this.distributionError = true;
      return;
    }

    if (this.expenseForm.invalid) {
      return;
    }

    const session = this.memberSessionService.getSession();
    if (
      !session ||
      String(session.id_familia_miembro) !== this.memberId ||
      String(session.id_familia_grupo) !== this.familyGroupId
    ) {
      this.toastr.error('La sesión no está disponible o no corresponde al integrante. Ingresa nuevamente.');
      return;
    }
    const instrument = session.medios_financieros.find(
      (item) => String(item.id_miembro_medio) === formValue.medioFinancieroId,
    );
    if (!instrument) {
      this.expenseForm.controls['medioFinancieroId'].setErrors({ unavailable: true });
      return;
    }

    if (
      isFamilyExpense &&
      (session.integrantes.length !== this.activeFamilyMembers.length ||
        this.activeFamilyMembers.some(
          (member) => !session.integrantes.some(
            (current) => current.id_familia_miembro === member.id_familia_miembro,
          ),
        ))
    ) {
      this.activeFamilyMembers = [];
      this.distribution.clear();
      this.familyMembersError = true;
      this.toastr.error('La lista de integrantes cambió. Selecciona nuevamente el tipo de gasto.');
      return;
    }

    const amount = Number(formValue.monto);
    const concept = String(formValue.concepto ?? '').trim();
    if (
      !this.memberId ||
      !formValue.fechaGasto ||
      !concept ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      this.toastr.error('Verifica los datos del gasto antes de guardar.');
      return;
    }

    this.isSaving = true;
    this.expenseService
      .registerExpense({
        familiarId: this.memberId,
        tipoGasto: formValue.tipoGasto,
        medioFinancieroId: formValue.medioFinancieroId,
        categoria: formValue.categoria,
        fechaGasto: formValue.fechaGasto,
        concepto: concept,
        monto: amount,
        compraEnCuotas: formValue.compraEnCuotas,
        ...(formValue.compraEnCuotas ? { cantidadCuotas: Number(formValue.cantidadCuotas) } : {}),
        participantes: isFamilyExpense
          ? this.activeFamilyMembers.map((member, index) => ({
              familiarId: String(member.id_familia_miembro),
              porcentaje: Number(this.distribution.at(index).value),
            }))
          : [],
      })
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.toastr.success('Gasto registrado correctamente');
          this.modalRef?.close();
          this.modalRef = null;
        },
        error: () => {
          this.isSaving = false;
          this.toastr.error('No se pudo registrar el gasto. Inténtalo nuevamente.');
        },
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.expenseForm.get(fieldName);
    return Boolean(control?.invalid && (control.touched || this.submitted));
  }

  getFieldError(fieldName: string): string {
    const control = this.expenseForm.get(fieldName);
    if (control?.hasError('required')) {
      const requiredMessages: Record<string, string> = {
        fechaGasto: 'La fecha del gasto es obligatoria',
        medioFinancieroId: 'El medio financiero es obligatorio',
        categoria: 'La categoría es obligatoria',
        concepto: 'El concepto es obligatorio',
        monto: 'El monto es obligatorio',
        cantidadCuotas: 'La cantidad de cuotas es obligatoria',
      };
      return requiredMessages[fieldName] || 'Este campo es obligatorio';
    }

    if (fieldName === 'concepto' && control?.hasError('pattern')) {
      return 'El concepto es obligatorio';
    }

    if (fieldName === 'medioFinancieroId' && control?.hasError('unavailable')) {
      return 'Seleccione un medio financiero disponible';
    }

    if (fieldName === 'monto' && control?.hasError('min')) {
      return 'El monto debe ser mayor a cero';
    }

    if (fieldName === 'cantidadCuotas' && control?.hasError('min')) {
      return 'La cantidad de cuotas debe ser un entero mayor que cero';
    }

    if (fieldName === 'cantidadCuotas' && control?.hasError('pattern')) {
      return 'La cantidad de cuotas debe ser un entero mayor que cero';
    }

    return '';
  }

  get totalParticipation(): number {
    return Number(
      this.distribution.controls
        .reduce((total, control) => total + (Number(control.value) || 0), 0)
        .toFixed(2),
    );
  }

  get financialPeriod(): string {
    const date = this.expenseForm.controls['fechaGasto'].value;
    const instrument = this.financialInstruments.find(
      (item) => String(item.id_miembro_medio) === this.expenseForm.controls['medioFinancieroId'].value,
    );
    if (!date || !instrument) {
      return '';
    }

    const [yearText, monthText, dayText] = date.split('-');
    let year = Number(yearText);
    let month = Number(monthText);
    const day = Number(dayText);

    if (
      instrument.fecha_cierre !== null &&
      day > instrument.fecha_cierre
    ) {
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    return `${year}${String(month).padStart(2, '0')}`;
  }

  private setSessionDistribution(): void {
    this.distribution.clear();
    this.activeFamilyMembers.forEach((member) => {
      this.distribution.push(
        new FormControl(member.participacion, {
          nonNullable: true,
          validators: [Validators.required, Validators.min(0), Validators.max(100)],
        }),
      );
    });
  }

  private getTodayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
