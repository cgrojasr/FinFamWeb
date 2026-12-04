import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FamilyGroupService, FamilyGroup, FamilyMember } from '../services/family-group.service';
import { MembersRegister } from '../../members/members';

@Component({
  imports: [CommonModule, ReactiveFormsModule, MembersRegister],
  selector: 'app-group-details',
  styleUrl: './details.css',
  templateUrl: './details.html',
})
export class GroupDetails implements OnInit {
  @ViewChild(MembersRegister) membersRegister!: MembersRegister;

  familyGroup: FamilyGroup | null = null;
  familyMembers: FamilyMember[] = [];
  isLoading = true;
  errorMessage = '';
  isEditMode = false;
  editForm: FormGroup;
  isSaving = false;
  fieldErrors: { [key: string]: string[] } = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private familyGroupService: FamilyGroupService,
    private fb: FormBuilder
  ) {
    this.editForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: [''],
    });
  }

  ngOnInit(): void {
    this.loadGroupDetail();
  }

  loadGroupDetail(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage = 'El identificador del grupo familiar no es válido';
      this.isLoading = false;
      return;
    }

    this.familyGroupService.getFamilyGroupById(id).subscribe({
      next: (group) => {
        this.familyGroup = group;
        this.loadFamilyMembers(id);
      },
      error: () => {
        this.errorMessage = 'El grupo familiar no existe';
        this.isLoading = false;
      },
    });
  }

  loadFamilyMembers(groupId: string): void {
    this.familyGroupService.getFamilyMembers(groupId).subscribe({
      next: (members) => {
        this.familyMembers = members;
        this.isLoading = false;
      },
      error: () => {
        this.familyMembers = [];
        this.isLoading = false;
      },
    });
  }

  enterEditMode(): void {
    if (!this.familyGroup) return;

    this.isEditMode = true;
    this.editForm.patchValue({
      name: this.familyGroup.name,
      description: this.familyGroup.description || '',
    });
  }

  cancelEdit(): void {
    this.isEditMode = false;
    this.fieldErrors = {};
    this.errorMessage = '';
  }

  validateAndSave(): void {
    this.fieldErrors = {};
    this.errorMessage = '';

    if (!this.editForm.valid) {
      this.showFieldErrors();
      return;
    }

    const name = this.editForm.get('name')?.value?.trim();
    const validation = this.familyGroupService.validateFamilyGroupName(name, this.familyGroup?.id);

    if (!validation.isValid) {
      this.fieldErrors['name'] = validation.errors;
      return;
    }

    this.showConfirmationDialog();
  }

  private showConfirmationDialog(): void {
    const name = this.editForm.get('name')?.value;
    const message = `¿Desea guardar los cambios realizados en el grupo familiar "${name}"?`;

    if (confirm(message)) {
      this.saveChanges();
    }
  }

  private saveChanges(): void {
    if (!this.familyGroup) return;

    this.isSaving = true;
    const updateData: Partial<FamilyGroup> = {
      name: this.editForm.get('name')?.value?.trim(),
      description: this.editForm.get('description')?.value?.trim() || undefined,
    };

    this.familyGroupService.updateFamilyGroup(this.familyGroup.id!, updateData).subscribe({
      next: (updatedGroup) => {
        this.familyGroup = updatedGroup;
        this.isEditMode = false;
        this.isSaving = false;
        this.showSuccessMessage();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.message || 'Error al actualizar el grupo familiar';
      },
    });
  }

  private showSuccessMessage(): void {
    alert('Grupo familiar actualizado correctamente');
  }

  private showFieldErrors(): void {
    const nameControl = this.editForm.get('name');
    if (nameControl?.hasError('required')) {
      this.fieldErrors['name'] = ['El nombre de la familia es obligatorio'];
    } else if (nameControl?.hasError('minlength')) {
      this.fieldErrors['name'] = ['El nombre de la familia debe tener al menos 3 caracteres'];
    } else if (nameControl?.hasError('maxlength')) {
      this.fieldErrors['name'] = ['El nombre de la familia no puede superar los 100 caracteres'];
    }
  }

  onMemberAdded(newMember: FamilyMember): void {
    this.loadFamilyMembers(this.familyGroup?.id || '');
  }

  goBack(): void {
    this.router.navigate(['/admin']);
  }

  getStatusClass(status: string): string {
    return status === 'Activo' ? 'badge-success' : 'badge-danger';
  }
}

