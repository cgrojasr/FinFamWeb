import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GroupDetails } from './details';
import { FamilyGroupService, FamilyGroup, FamilyMember } from '../services/family-group.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';

describe('GroupDetails Component', () => {
  let component: GroupDetails;
  let mockFamilyGroupService: Partial<FamilyGroupService>;
  let mockActivatedRoute: any;
  let mockRouter: Partial<Router>;
  let formBuilder: FormBuilder;

  beforeEach(() => {
    mockFamilyGroupService = {
      getFamilyGroupById: vi.fn(),
      getFamilyMembers: vi.fn(),
      updateFamilyGroup: vi.fn(),
      validateFamilyGroupName: vi.fn(),
    };

    mockActivatedRoute = {
      snapshot: {
        paramMap: {
          get: vi.fn((key: string) => (key === 'id' ? '1' : null)),
          has: vi.fn(),
          getAll: vi.fn(),
          keys: [],
        },
      },
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    formBuilder = new FormBuilder();

    component = new GroupDetails(
      mockActivatedRoute,
      mockRouter as any,
      mockFamilyGroupService as any,
      formBuilder
    );
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with isEditMode set to false', () => {
      expect(component.isEditMode).toBe(false);
    });

    it('should load group detail on init', () => {
      const mockGroup: FamilyGroup = {
        id: '1',
        name: 'Familia García',
        description: 'Test family',
        status: 'Activo',
        createdAt: new Date(),
      };

      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(of(mockGroup));
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.ngOnInit();

      expect(mockFamilyGroupService.getFamilyGroupById).toHaveBeenCalledWith('1');
      expect(component.familyGroup).toEqual(mockGroup);
    });
  });

  describe('Load Group Detail', () => {
    it('should successfully load a family group', () => {
      const mockGroup: FamilyGroup = {
        id: '1',
        name: 'Familia Rodríguez',
        description: 'Main family',
        status: 'Activo',
        createdAt: new Date('2024-01-15'),
      };

      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(of(mockGroup));
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.loadGroupDetail();

      expect(component.familyGroup).toEqual(mockGroup);
      expect(component.isLoading).toBe(false);
    });

    it('should handle invalid group id', () => {
      mockActivatedRoute.snapshot.paramMap.get = vi.fn(() => null);

      component.loadGroupDetail();

      expect(component.errorMessage).toBe('El identificador del grupo familiar no es válido');
      expect(component.isLoading).toBe(false);
    });

    it('should handle group not found error', () => {
      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(
        throwError(() => ({ message: 'Not found' }))
      );

      component.loadGroupDetail();

      expect(component.errorMessage).toBe('El grupo familiar no existe');
      expect(component.isLoading).toBe(false);
    });
  });

  describe('Load Family Members', () => {
    it('should load family members for a group', () => {
      const mockMembers: FamilyMember[] = [
        {
          id: '1',
          fullName: 'Juan García',
          relationship: 'Padre',
          status: 'Activo',
        },
        {
          id: '2',
          fullName: 'María García',
          relationship: 'Madre',
          status: 'Activo',
        },
      ];

      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of(mockMembers));

      component.loadFamilyMembers('1');

      expect(component.familyMembers).toEqual(mockMembers);
      expect(component.isLoading).toBe(false);
    });

    it('should handle empty family members list', () => {
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.loadFamilyMembers('1');

      expect(component.familyMembers).toEqual([]);
      expect(component.isLoading).toBe(false);
    });

    it('should handle member load error gracefully', () => {
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(
        throwError(() => ({ message: 'Error' }))
      );

      component.loadFamilyMembers('1');

      expect(component.familyMembers).toEqual([]);
      expect(component.isLoading).toBe(false);
    });
  });

  describe('Navigation', () => {
    it('should navigate back to admin list', () => {
      component.goBack();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/admin']);
    });
  });

  describe('Status Badge Styling', () => {
    it('should return success class for active status', () => {
      expect(component.getStatusClass('Activo')).toBe('badge-success');
    });

    it('should return danger class for inactive status', () => {
      expect(component.getStatusClass('Inactivo')).toBe('badge-danger');
    });
  });

  describe('Edit Mode', () => {
    it('should enter edit mode and populate form with current values', () => {
      const mockGroup: FamilyGroup = {
        id: '1',
        name: 'Familia García',
        description: 'Test family',
        status: 'Activo',
        createdAt: new Date(),
      };

      component.familyGroup = mockGroup;
      component.enterEditMode();

      expect(component.isEditMode).toBe(true);
      expect(component.editForm.get('name')?.value).toBe('Familia García');
      expect(component.editForm.get('description')?.value).toBe('Test family');
    });

    it('should cancel edit mode and reset form', () => {
      component.isEditMode = true;
      component.editForm.patchValue({ name: 'New Name' });
      component.fieldErrors = { name: ['Error'] };
      component.errorMessage = 'Some error';

      component.cancelEdit();

      expect(component.isEditMode).toBe(false);
      expect(component.fieldErrors).toEqual({});
      expect(component.errorMessage).toBe('');
    });
  });

  describe('Form Validation', () => {
    it('should validate required name field', () => {
      component.editForm.patchValue({ name: '' });

      expect(component.editForm.get('name')?.hasError('required')).toBe(true);
      expect(component.editForm.valid).toBe(false);
    });

    it('should validate minimum length of name', () => {
      component.editForm.patchValue({ name: 'AB' });

      expect(component.editForm.get('name')?.hasError('minlength')).toBe(true);
      expect(component.editForm.valid).toBe(false);
    });

    it('should validate maximum length of name', () => {
      const longName = 'A'.repeat(101);
      component.editForm.patchValue({ name: longName });

      expect(component.editForm.get('name')?.hasError('maxlength')).toBe(true);
      expect(component.editForm.valid).toBe(false);
    });

    it('should accept valid family name', () => {
      component.editForm.patchValue({ name: 'Familia García' });

      expect(component.editForm.get('name')?.valid).toBe(true);
      expect(component.editForm.valid).toBe(true);
    });
  });

  describe('Scenario 1: View Family Group Detail', () => {
    it('should display complete family group information', () => {
      const mockGroup: FamilyGroup = {
        id: '2',
        name: 'Familia Rodríguez',
        description: 'Grupo familiar residente en Lima',
        status: 'Activo',
        createdAt: new Date('2024-01-10'),
      };

      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(of(mockGroup));
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.loadGroupDetail();

      expect(component.familyGroup).toEqual(mockGroup);
      expect(component.familyGroup!.name).toBe('Familia Rodríguez');
      expect(component.familyGroup!.description).toBe('Grupo familiar residente en Lima');
      expect(component.familyGroup!.status).toBe('Activo');
      expect(component.familyGroup!.createdAt).toEqual(new Date('2024-01-10'));
    });
  });

  describe('Scenario 2: View Associated Members', () => {
    it('should display all associated family members with details', () => {
      const mockMembers: FamilyMember[] = [
        {
          id: '2-1',
          familyGroupId: '2',
          fullName: 'Juan Rodríguez',
          relationship: 'Padre',
          status: 'Activo',
        },
        {
          id: '2-2',
          familyGroupId: '2',
          fullName: 'María García',
          relationship: 'Madre',
          status: 'Activo',
        },
        {
          id: '2-3',
          familyGroupId: '2',
          fullName: 'Ana Rodríguez',
          relationship: 'Hija',
          status: 'Activo',
        },
        {
          id: '2-4',
          familyGroupId: '2',
          fullName: 'Luis Rodríguez',
          relationship: 'Hijo',
          status: 'Activo',
        },
      ];

      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of(mockMembers));

      component.loadFamilyMembers('2');

      expect(component.familyMembers.length).toBe(4);
      expect(component.familyMembers).toEqual(mockMembers);
      expect(component.familyMembers[0].fullName).toBe('Juan Rodríguez');
      expect(component.familyMembers[0].relationship).toBe('Padre');
    });
  });

  describe('Scenario 3: Family Group Without Members', () => {
    it('should show informative message when no members exist', () => {
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.loadFamilyMembers('3');

      expect(component.familyMembers).toEqual([]);
      expect(component.familyMembers.length).toBe(0);
    });
  });

  describe('Scenario 4: Inactive Family Group Consultation', () => {
    it('should display complete information for inactive group', () => {
      const mockInactiveGroup: FamilyGroup = {
        id: '3',
        name: 'Familia Pérez',
        description: 'Familia ampliada',
        status: 'Inactivo',
        createdAt: new Date('2024-01-05'),
      };

      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(of(mockInactiveGroup));
      (mockFamilyGroupService.getFamilyMembers as any).mockReturnValue(of([]));

      component.loadGroupDetail();

      expect(component.familyGroup).toEqual(mockInactiveGroup);
      expect(component.familyGroup!.status).toBe('Inactivo');
    });
  });

  describe('Scenario 5: Return to Family Group List', () => {
    it('should navigate back to list when clicking return button', () => {
      component.goBack();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/admin']);
    });
  });

  describe('Scenario 6: Edit Family Group', () => {
    it('should enter edit mode when edit button is clicked', () => {
      const mockGroup: FamilyGroup = {
        id: '1',
        name: 'Familia García',
        description: 'Test family',
        status: 'Activo',
        createdAt: new Date(),
      };

      component.familyGroup = mockGroup;
      component.enterEditMode();

      expect(component.isEditMode).toBe(true);
      expect(component.editForm.get('name')?.value).toBe('Familia García');
    });
  });

  describe('Scenario 7: Non-Existent Family Group', () => {
    it('should show error when group does not exist', () => {
      (mockFamilyGroupService.getFamilyGroupById as any).mockReturnValue(
        throwError(() => ({ message: 'Group not found' }))
      );

      component.loadGroupDetail();

      expect(component.errorMessage).toBe('El grupo familiar no existe');
      expect(component.familyGroup).toBeNull();
    });
  });
});
