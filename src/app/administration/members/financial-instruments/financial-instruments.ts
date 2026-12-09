import { Component, Input, Output, EventEmitter, OnInit, ViewChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { FamilyMember } from '../../group/services/family-group.service';

export type FinancialInstrumentType = 'TARJETA_CREDITO' | 'TARJETA_DEBITO' | 'BILLETERA_DIGITAL';

export interface FinancialInstrument {
  id?: string;
  familiarId?: string;
  nombreMedio: string;
  tipo: FinancialInstrumentType;
  diaCierre?: number;
  estado: 'ACTIVO' | 'INACTIVO';
  fechaRegistro?: Date;
}

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-financial-instruments',
  styleUrl: './financial-instruments.css',
  templateUrl: './financial-instruments.html',
})
export class FinancialInstruments implements OnInit {
  @Input() familyMember: FamilyMember | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() instrumentAdded = new EventEmitter<FinancialInstrument>();
  @ViewChild('financialInstrumentsModal') financialInstrumentsModal!: TemplateRef<any>;

  instrumentos: FinancialInstrument[] = [];
  showAddForm = false;
  instrumentForm: FormGroup;
  formErrors: { [key: string]: string[] } = {};
  isSaving = false;
  modalRef: NgbModalRef | null = null;

  instrumentTypes = [
    { value: 'TARJETA_CREDITO', label: 'Tarjeta de Crédito' },
    { value: 'TARJETA_DEBITO', label: 'Tarjeta de Débito' },
    { value: 'BILLETERA_DIGITAL', label: 'Billetera Digital' },
  ];

  constructor(
    private fb: FormBuilder,
    private modalService: NgbModal
  ) {
    this.instrumentForm = this.fb.group({
      nombreMedio: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      tipo: ['', Validators.required],
      diaCierre: [''],
    });
  }

  ngOnInit(): void {
    this.loadInstruments();
    this.setupFormValidation();
  }

  private setupFormValidation(): void {
    this.instrumentForm.get('tipo')?.valueChanges.subscribe((tipo) => {
      const diaCierreControl = this.instrumentForm.get('diaCierre');
      if (tipo === 'TARJETA_CREDITO') {
        diaCierreControl?.setValidators([
          Validators.required,
          Validators.min(1),
          Validators.max(31),
        ]);
      } else {
        diaCierreControl?.clearValidators();
      }
      diaCierreControl?.updateValueAndValidity();
    });
  }

  loadInstruments(): void {
    if (!this.familyMember?.id) return;

    this.instrumentos = [
      {
        id: '1',
        familiarId: this.familyMember.id,
        nombreMedio: 'Visa Gold BCP',
        tipo: 'TARJETA_CREDITO',
        diaCierre: 21,
        estado: 'ACTIVO',
        fechaRegistro: new Date('2024-01-15'),
      },
      {
        id: '2',
        familiarId: this.familyMember.id,
        nombreMedio: 'Yape',
        tipo: 'BILLETERA_DIGITAL',
        estado: 'ACTIVO',
        fechaRegistro: new Date('2024-01-10'),
      },
    ];
  }

  openModal(): void {
    if (!this.financialInstrumentsModal) {
      return;
    }
    this.showAddForm = false;
    this.instrumentForm.reset();
    this.formErrors = {};
    this.modalRef = this.modalService.open(this.financialInstrumentsModal, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false,
    });
  }

  openAddForm(): void {
    this.showAddForm = true;
    this.instrumentForm.reset();
    this.formErrors = {};
  }

  cancelAddForm(): void {
    this.showAddForm = false;
    this.instrumentForm.reset();
    this.formErrors = {};
  }

  saveInstrument(): void {
    this.formErrors = {};

    if (!this.instrumentForm.valid) {
      this.showFieldErrors();
      return;
    }

    const tipo = this.instrumentForm.get('tipo')?.value as FinancialInstrumentType;

    if (tipo === 'TARJETA_CREDITO') {
      const diaCierre = this.instrumentForm.get('diaCierre')?.value;
      if (!diaCierre) {
        this.formErrors['diaCierre'] = ['El día de cierre es obligatorio'];
        return;
      }
      if (diaCierre < 1 || diaCierre > 31) {
        this.formErrors['diaCierre'] = ['El día de cierre debe estar entre 1 y 31'];
        return;
      }
    }

    const nuevoInstrumento: FinancialInstrument = {
      id: `${Date.now()}`,
      familiarId: this.familyMember?.id,
      nombreMedio: this.instrumentForm.get('nombreMedio')?.value?.trim(),
      tipo: tipo,
      diaCierre:
        tipo === 'TARJETA_CREDITO'
          ? parseInt(this.instrumentForm.get('diaCierre')?.value)
          : undefined,
      estado: 'ACTIVO',
      fechaRegistro: new Date(),
    };

    this.isSaving = true;

    setTimeout(() => {
      this.instrumentos.push(nuevoInstrumento);
      this.instrumentAdded.emit(nuevoInstrumento);
      this.isSaving = false;
      this.showAddForm = false;
      this.instrumentForm.reset();
    }, 500);
  }

  private showFieldErrors(): void {
    const nombreMedioControl = this.instrumentForm.get('nombreMedio');
    if (nombreMedioControl?.hasError('required')) {
      this.formErrors['nombreMedio'] = ['El nombre del medio financiero es obligatorio'];
    } else if (nombreMedioControl?.hasError('minlength')) {
      this.formErrors['nombreMedio'] = [
        'El nombre del medio debe tener al menos 3 caracteres',
      ];
    } else if (nombreMedioControl?.hasError('maxlength')) {
      this.formErrors['nombreMedio'] = [
        'El nombre del medio no puede superar los 100 caracteres',
      ];
    }

    const tipoControl = this.instrumentForm.get('tipo');
    if (tipoControl?.hasError('required')) {
      this.formErrors['tipo'] = ['El tipo de medio financiero es obligatorio'];
    }
  }

  getInstrumentTypeLabel(tipo: FinancialInstrumentType): string {
    return this.instrumentTypes.find((t) => t.value === tipo)?.label || tipo;
  }

  getDiaCierreDisplay(instrumento: FinancialInstrument): string {
    return instrumento.diaCierre ? instrumento.diaCierre.toString() : '-';
  }

  closeModal(): void {
    if (this.modalRef) {
      this.modalRef.dismiss();
    }
    this.close.emit();
  }

  getInstrumentCount(): number {
    return this.instrumentos.length;
  }
}
