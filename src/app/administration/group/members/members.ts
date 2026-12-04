import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FamilyGroupService, FamilyMember } from '../services/family-group.service';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-members-register',
  styleUrl: './members.css',
  templateUrl: './members.html',
})
export class MembersRegister {
  @Input() familyGroupId: string | null = null;
  @Output() memberAdded = new EventEmitter<FamilyMember>();

  registerForm: FormGroup;
  isOpen = false;
  isSaving = false;
  fieldErrors: { [key: string]: string[] } = {};
  errorMessage = '';

  relationshipOptions = [
    { value: 'Padre', label: 'Padre' },
    { value: 'Madre', label: 'Madre' },
    { value: 'Hijo', label: 'Hijo' },
    { value: 'Hija', label: 'Hija' },
    { value: 'Hermano', label: 'Hermano' },
    { value: 'Hermana', label: 'Hermana' },
    { value: 'Abuelo', label: 'Abuelo' },
    { value: 'Abuela', label: 'Abuela' },
  ];

  constructor(
    private fb: FormBuilder,
    private familyGroupService: FamilyGroupService
  ) {
    this.registerForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      relationship: ['', Validators.required],
    });
  }

  openModal(): void {
    this.isOpen = true;
    this.registerForm.reset();
    this.fieldErrors = {};
    this.errorMessage = '';
  }

  closeModal(): void {
    this.isOpen = false;
    this.registerForm.reset();
    this.fieldErrors = {};
    this.errorMessage = '';
  }

  validateAndSave(): void {
    this.fieldErrors = {};
    this.errorMessage = '';

    if (!this.registerForm.valid) {
      this.showFieldErrors();
      return;
    }

    this.saveMember();
  }

  private showFieldErrors(): void {
    const fullNameControl = this.registerForm.get('fullName');
    if (fullNameControl?.hasError('required')) {
      this.fieldErrors['fullName'] = ['El nombre es obligatorio'];
    } else if (fullNameControl?.hasError('minlength')) {
      this.fieldErrors['fullName'] = ['El nombre debe tener al menos 2 caracteres'];
    } else if (fullNameControl?.hasError('maxlength')) {
      this.fieldErrors['fullName'] = ['El nombre no puede superar 100 caracteres'];
    }

    const relationshipControl = this.registerForm.get('relationship');
    if (relationshipControl?.hasError('required')) {
      this.fieldErrors['relationship'] = ['Debe seleccionar un parentesco'];
    }
  }

  private saveMember(): void {
    if (!this.familyGroupId) {
      this.errorMessage = 'No se pudo identificar el grupo familiar';
      return;
    }

    this.isSaving = true;
    const memberData = {
      fullName: this.registerForm.get('fullName')?.value?.trim(),
      relationship: this.registerForm.get('relationship')?.value,
      status: 'Activo' as const,
    };

    this.familyGroupService.addFamilyMember(this.familyGroupId, memberData).subscribe({
      next: (newMember: FamilyMember) => {
        this.isSaving = false;
        this.memberAdded.emit(newMember);
        this.closeModal();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.message || 'Error al registrar el familiar';
      },
    });
  }
}

