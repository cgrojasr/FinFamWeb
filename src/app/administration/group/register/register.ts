import { Component, OnInit, Output, EventEmitter, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FamilyGroupService, FamilyGroup } from '../services/family-group.service';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register implements OnInit {
  @Input() showTrigger = true;
  @Output() groupCreated = new EventEmitter<FamilyGroup>();

  familyGroupForm!: FormGroup;
  isModalOpen = signal(false);
  isLoading = false;
  successMessage = '';
  errorMessages: string[] = [];
  showSuccessAlert = false;
  showErrorAlert = false;

  constructor(
    private formBuilder: FormBuilder,
    private familyGroupService: FamilyGroupService
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    this.initializeForm();
  }

  private initializeForm(): void {
    this.familyGroupForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(500)]],
    });
  }

  openModal(): void {
    this.isModalOpen.set(true);
    this.familyGroupForm.reset({ name: '', description: '' });
    this.errorMessages = [];
    this.successMessage = '';
    this.showErrorAlert = false;
    this.showSuccessAlert = false;
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.familyGroupForm.reset({ name: '', description: '' });
    this.errorMessages = [];
    this.successMessage = '';
    this.showErrorAlert = false;
    this.showSuccessAlert = false;
  }

  onSubmit(): void {
    this.errorMessages = [];
    this.showErrorAlert = false;

    const name = this.familyGroupForm.get('name')?.value;

    const validation = this.familyGroupService.validateFamilyGroupName(name);

    if (!validation.isValid) {
      this.errorMessages = validation.errors;
      this.showErrorAlert = true;
      return;
    }

    this.isLoading = true;

    const newGroup: FamilyGroup = {
      name: this.familyGroupForm.get('name')?.value.trim(),
      description: this.familyGroupForm.get('description')?.value?.trim() || '',
      status: 'Activo',
    };

    this.familyGroupService.createFamilyGroup(newGroup).subscribe({
      next: (createdGroup) => {
        this.isLoading = false;
        this.successMessage = 'Grupo familiar registrado correctamente';
        this.showSuccessAlert = true;
        this.familyGroupForm.reset({ name: '', description: '' });
        this.groupCreated.emit(createdGroup);

        setTimeout(() => {
          this.closeModal();
        }, 2000);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessages = [error.message || 'Error al crear el grupo familiar'];
        this.showErrorAlert = true;
      },
    });
  }

  get nameControl() {
    return this.familyGroupForm.get('name');
  }

  get descriptionControl() {
    return this.familyGroupForm.get('description');
  }

  getNameErrorMessage(): string {
    const control = this.nameControl;
    if (!control) return '';

    if (control.hasError('required')) {
      return 'El nombre de la familia es obligatorio';
    }
    if (control.hasError('minlength')) {
      return 'El nombre de la familia debe tener al menos 3 caracteres';
    }
    if (control.hasError('maxlength')) {
      return 'El nombre de la familia no puede superar los 100 caracteres';
    }
    return '';
  }

  get isFormValid(): boolean {
    return this.familyGroupForm.valid && !this.isLoading;
  }
}
