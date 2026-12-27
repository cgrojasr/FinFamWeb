import { CommonModule } from '@angular/common';
import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { IncomeService } from '../services/income.service';
import { MemberSessionService } from '../member-session.service';
import type { MemberSession } from '../services/family-member.service';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-income-register',
  styleUrl: './income-register.css',
  templateUrl: './income-register.html',
})
export class IncomeRegister {
  @Input({ required: true }) memberId = '';
  @ViewChild('incomeModal') incomeModal!: TemplateRef<unknown>;

  readonly incomeForm: FormGroup;

  financialInstruments: MemberSession['medios_financieros'] = [];
  isSaving = false;
  submitted = false;
  modalRef: NgbModalRef | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private modalService: NgbModal,
    private incomeService: IncomeService,
    private memberSessionService: MemberSessionService,
    private toastr: ToastrService,
  ) {
    this.incomeForm = this.formBuilder.group({
      fechaIngreso: [this.getTodayDate(), Validators.required],
      medioFinancieroId: ['', Validators.required],
      concepto: ['', [Validators.required, Validators.pattern(/\S/)]],
      monto: [null as number | null, [Validators.required, Validators.min(0.01)]],
    });
  }

  openModal(): void {
    if (!this.memberId) {
      this.toastr.error('No se pudo identificar al integrante que registra el ingreso.');
      return;
    }

    const session = this.memberSessionService.getSession();
    if (!session || String(session.id_familia_miembro) !== this.memberId) {
      this.financialInstruments = [];
      this.toastr.error('La sesión no está disponible o no corresponde al integrante. Ingresa nuevamente.');
      return;
    }

    this.incomeForm.reset({
      fechaIngreso: this.getTodayDate(),
      medioFinancieroId: '',
      concepto: '',
      monto: null,
    });
    this.submitted = false;
    this.financialInstruments = session.medios_financieros;
    this.modalRef = this.modalService.open(this.incomeModal, {
      size: 'lg',
      backdrop: true,
      keyboard: true,
    });

  }

  closeModal(): void {
    this.modalRef?.dismiss();
    this.modalRef = null;
  }

  saveIncome(): void {
    this.submitted = true;
    this.incomeForm.markAllAsTouched();

    if (this.incomeForm.invalid || this.isSaving) {
      return;
    }

    const formValue = this.incomeForm.getRawValue();
    const session = this.memberSessionService.getSession();
    if (!session || String(session.id_familia_miembro) !== this.memberId) {
      this.toastr.error('La sesión no está disponible o no corresponde al integrante. Ingresa nuevamente.');
      return;
    }
    const instrument = session.medios_financieros.find(
      (item) => String(item.id_miembro_medio) === formValue.medioFinancieroId,
    );
    if (!instrument) {
      this.incomeForm.controls['medioFinancieroId'].setErrors({ unavailable: true });
      return;
    }

    const memberId = this.memberId;
    const medioFinancieroId = formValue.medioFinancieroId;
    const fechaIngreso = formValue.fechaIngreso;
    const concepto = formValue.concepto?.trim();
    const monto = formValue.monto;
    if (
      !memberId ||
      !medioFinancieroId ||
      !fechaIngreso ||
      !concepto ||
      monto === null ||
      monto <= 0
    ) {
      this.toastr.error('Verifica los datos del ingreso antes de guardar.');
      return;
    }

    this.isSaving = true;
    this.incomeService
      .registerIncome({
        familiarId: memberId,
        medioFinancieroId,
        fechaIngreso,
        concepto,
        monto,
      })
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.toastr.success('Ingreso registrado correctamente');
          this.modalRef?.close();
          this.modalRef = null;
        },
        error: () => {
          this.isSaving = false;
          this.toastr.error('No se pudo registrar el ingreso. Inténtalo nuevamente.');
        },
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.incomeForm.get(fieldName);
    return Boolean(control?.invalid && (control.touched || this.submitted));
  }

  getFieldError(fieldName: string): string {
    const control = this.incomeForm.get(fieldName);
    if (control?.hasError('required')) {
      const requiredMessages: Record<string, string> = {
        fechaIngreso: 'La fecha del ingreso es obligatoria',
        medioFinancieroId: 'El medio financiero es obligatorio',
        concepto: 'El concepto es obligatorio',
        monto: 'El monto es obligatorio',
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

    return '';
  }

  get financialPeriod(): string {
    const date = this.incomeForm.controls['fechaIngreso'].value;
    const instrument = this.financialInstruments.find(
      (item) => String(item.id_miembro_medio) === this.incomeForm.controls['medioFinancieroId'].value,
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

  private getTodayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
