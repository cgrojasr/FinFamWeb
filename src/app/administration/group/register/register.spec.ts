import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Register } from './register';
import { FamilyGroupService } from '../services/family-group.service';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';

describe('Register Component', () => {
  let component: Register;
  let familyGroupService: FamilyGroupService;

  beforeEach(() => {
    familyGroupService = new FamilyGroupService();
    const formBuilder = new FormBuilder();
    component = new Register(formBuilder, familyGroupService);
    component.ngOnInit();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Form Initialization', () => {
    it('should initialize the form with empty values', () => {
      expect(component.familyGroupForm).toBeDefined();
      expect(component.familyGroupForm.get('name')?.value).toBe('');
      expect(component.familyGroupForm.get('description')?.value).toBe('');
    });

    it('should have required validator on name control', () => {
      const nameControl = component.nameControl;
      nameControl?.setValue('');
      expect(nameControl?.hasError('required')).toBe(true);
    });
  });

  describe('Modal Operations', () => {
    it('should open modal', () => {
      component.openModal();
      expect(component.isModalOpen()).toBe(true);
    });

    it('should close modal', () => {
      component.openModal();
      component.closeModal();
      expect(component.isModalOpen()).toBe(false);
    });

    it('should reset form when closing modal', () => {
      component.familyGroupForm.patchValue({
        name: 'Test Family',
        description: 'Test Description',
      });
      component.closeModal();
      expect(component.familyGroupForm.get('name')?.value).toBe('');
      expect(component.familyGroupForm.get('description')?.value).toBe('');
    });

    it('should clear error messages when opening modal', () => {
      component.errorMessages = ['Error 1', 'Error 2'];
      component.openModal();
      expect(component.errorMessages).toEqual([]);
    });
  });

  describe('Form Validation', () => {
    it('should validate required name field', () => {
      const nameControl = component.nameControl;
      nameControl?.setValue('');
      expect(nameControl?.hasError('required')).toBe(true);
    });

    it('should validate minimum length of name', () => {
      const nameControl = component.nameControl;
      nameControl?.setValue('AB');
      expect(nameControl?.hasError('minlength')).toBe(true);
    });

    it('should validate maximum length of name', () => {
      const nameControl = component.nameControl;
      const longName = 'A'.repeat(101);
      nameControl?.setValue(longName);
      expect(nameControl?.hasError('maxlength')).toBe(true);
    });

    it('should accept valid name', () => {
      const nameControl = component.nameControl;
      nameControl?.setValue('Familia Válida');
      expect(nameControl?.valid).toBe(true);
    });
  });

  describe('Error Messages', () => {
    it('should return correct error message for empty name', () => {
      component.nameControl?.setValue('');
      component.nameControl?.markAsTouched();
      const message = component.getNameErrorMessage();
      expect(message).toBe('El nombre de la familia es obligatorio');
    });

    it('should return correct error message for name too short', () => {
      component.nameControl?.setValue('AB');
      component.nameControl?.markAsTouched();
      const message = component.getNameErrorMessage();
      expect(message).toContain('3 caracteres');
    });

    it('should return correct error message for name too long', () => {
      component.nameControl?.setValue('A'.repeat(101));
      component.nameControl?.markAsTouched();
      const message = component.getNameErrorMessage();
      expect(message).toContain('100 caracteres');
    });
  });

  describe('Submit Form', () => {
    it('should validate before submitting', () => {
      component.familyGroupForm.patchValue({
        name: '',
        description: '',
      });
      component.onSubmit();
      expect(component.showErrorAlert).toBe(true);
      expect(component.errorMessages.length).toBeGreaterThan(0);
    });

    it('should disable submit button when form is invalid', () => {
      component.familyGroupForm.patchValue({
        name: '',
      });
      expect(component.isFormValid).toBe(false);
    });

    it('should enable submit button when form is valid', () => {
      component.familyGroupForm.patchValue({
        name: 'Familia Válida',
      });
      expect(component.isFormValid).toBe(true);
    });

    it('should disable submit button during loading', () => {
      component.familyGroupForm.patchValue({
        name: 'Familia Válida',
      });
      component.isLoading = true;
      expect(component.isFormValid).toBe(false);
    });
  });
});
