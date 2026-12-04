import { Component, Input, Output, EventEmitter, ViewChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { FamilyGroupService } from '../../group/services/family-group.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-members-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class MembersRegister {
  @Input() familyGroupId: string | null | undefined = null;
  @Output() memberAdded = new EventEmitter<any>();
  @ViewChild('registerModal') registerModal!: TemplateRef<any>;

  registerForm: FormGroup;
  isLoading = false;
  fieldErrors: { [key: string]: string[] } = {};
  modalRef: NgbModalRef | null = null;

  relationshipOptions = [
    { value: 'PADRE', label: 'Padre' },
    { value: 'MADRE', label: 'Madre' },
    { value: 'HIJO', label: 'Hijo' },
    { value: 'HIJA', label: 'Hija' },
    { value: 'HERMANO', label: 'Hermano' },
    { value: 'HERMANA', label: 'Hermana' },
    { value: 'ABUELO', label: 'Abuelo' },
    { value: 'ABUELA', label: 'Abuela' },
  ];

  constructor(
    private fb: FormBuilder,
    private modalService: NgbModal,
    private familyGroupService: FamilyGroupService,
    private toastr: ToastrService
  ) {
    this.registerForm = this.fb.group({
      nombre: ['', [Validators.required]],
      parentesco: ['', [Validators.required]],
    });
  }

  openModal(): void {
    this.registerForm.reset();
    this.fieldErrors = {};
    this.modalRef = this.modalService.open(this.registerModal, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false,
    });
  }

  closeModal(): void {
    if (this.modalRef) {
      this.modalRef.dismiss();
    }
  }

  saveMember(): void {
    if (!this.registerForm.valid || !this.familyGroupId) {
      this.fieldErrors = {};
      if (this.registerForm.get('nombre')?.invalid) {
        this.fieldErrors['nombre'] = ['El nombre es obligatorio'];
      }
      if (this.registerForm.get('parentesco')?.invalid) {
        this.fieldErrors['parentesco'] = ['Debe seleccionar un parentesco'];
      }
      return;
    }

    this.isLoading = true;
    const formData = {
      fullName: this.registerForm.get('nombre')?.value,
      relationship: this.registerForm.get('parentesco')?.value,
    };

    this.familyGroupService
      .addFamilyMember(this.familyGroupId, formData)
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          this.toastr.success('Familiar registrado correctamente');
          this.memberAdded.emit(response);
          this.closeModal();
        },
        error: (error) => {
          this.isLoading = false;
          if (error.error?.errors) {
            this.fieldErrors = error.error.errors;
          } else {
            this.toastr.error('Error al registrar el familiar');
          }
        },
      });
  }

  getRelationshipLabel(value: string): string {
    const option = this.relationshipOptions.find((opt) => opt.value === value);
    return option ? option.label : value;
  }
}
