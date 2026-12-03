import { describe, it, expect, beforeEach } from 'vitest';
import { FamilyGroupService, FamilyGroup } from './family-group.service';
import { firstValueFrom } from 'rxjs';

describe('FamilyGroupService', () => {
  let service: FamilyGroupService;

  beforeEach(() => {
    service = new FamilyGroupService();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getFamilyGroups', () => {
    it('should return family groups', async () => {
      const groups = await firstValueFrom(service.getFamilyGroups());

      expect(Array.isArray(groups)).toBe(true);
      expect(groups.length).toBeGreaterThan(0);
    });
  });

  describe('createFamilyGroup', () => {
    it('should create a new family group', async () => {
      const newGroup: FamilyGroup = {
        name: 'Nueva Familia Test',
        status: 'Activo',
      };

      const group = await firstValueFrom(service.createFamilyGroup(newGroup));

      expect(group.id).toBeDefined();
      expect(group.name).toBe('Nueva Familia Test');
      expect(group.status).toBe('Activo');
      expect(group.createdAt).toBeDefined();
    });

    it('should reject duplicate family name', async () => {
      const duplicateGroup: FamilyGroup = {
        name: 'Familia García',
        status: 'Activo',
      };

      await expect(
        firstValueFrom(service.createFamilyGroup(duplicateGroup))
      ).rejects.toMatchObject({
        message: 'Ya existe un grupo familiar con ese nombre',
      });
    });
  });

  describe('updateFamilyGroupStatus', () => {
    it('changes status without changing the creation date or associated members', async () => {
      const originalGroup = await firstValueFrom(service.getFamilyGroups());
      const group = originalGroup.find((item) => item.id === '1')!;
      const createdAt = group.createdAt;
      const members = await firstValueFrom(service.getFamilyMembers('1'));

      const updatedGroup = await firstValueFrom(
        service.updateFamilyGroupStatus('1', 'Inactivo')
      );

      expect(updatedGroup.status).toBe('Inactivo');
      expect(updatedGroup.createdAt).toBe(createdAt);
      expect(await firstValueFrom(service.getFamilyMembers('1'))).toEqual(members);
    });

    it('does not modify any group when the requested id does not exist', async () => {
      const groupsBeforeUpdate = await firstValueFrom(service.getFamilyGroups());

      await expect(
        firstValueFrom(service.updateFamilyGroupStatus('missing', 'Inactivo'))
      ).rejects.toMatchObject({ message: 'Grupo familiar no encontrado' });

      expect(await firstValueFrom(service.getFamilyGroups())).toEqual(groupsBeforeUpdate);
    });
  });

  describe('validateFamilyGroupName', () => {
    it('should validate required name', () => {
      const result = service.validateFamilyGroupName('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'El nombre de la familia es obligatorio'
      );
    });

    it('should validate minimum length', () => {
      const result = service.validateFamilyGroupName('AB');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'El nombre de la familia debe tener al menos 3 caracteres'
      );
    });

    it('should validate maximum length', () => {
      const longName = 'A'.repeat(101);
      const result = service.validateFamilyGroupName(longName);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'El nombre de la familia no puede superar los 100 caracteres'
      );
    });

    it('should validate duplicate name', () => {
      const result = service.validateFamilyGroupName('Familia García');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'Ya existe un grupo familiar con ese nombre'
      );
    });

    it('should accept valid name', () => {
      const result = service.validateFamilyGroupName('Nueva Familia Test');
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should accept name with exactly 3 characters', () => {
      const result = service.validateFamilyGroupName('ABC');
      expect(result.isValid).toBe(true);
    });

    it('should accept name with exactly 100 characters', () => {
      const name = 'A'.repeat(100);
      const result = service.validateFamilyGroupName(name);
      expect(result.isValid).toBe(true);
    });
  });
});
