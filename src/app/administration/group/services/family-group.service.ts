import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, of } from 'rxjs';

export interface FamilyGroup {
  id?: string;
  name: string;
  description?: string;
  status: 'Activo' | 'Inactivo';
  createdAt?: Date;
}

export interface FamilyMember {
  id?: string;
  familyGroupId?: string;
  fullName: string;
  relationship: string;
  status: 'Activo' | 'Inactivo';
}

@Injectable({
  providedIn: 'root',
})
export class FamilyGroupService {
  private familyGroups = new BehaviorSubject<FamilyGroup[]>([]);
  private mockData: FamilyGroup[] = [
    {
      id: '1',
      name: 'Familia García',
      description: 'Familia principal',
      status: 'Activo',
      createdAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      name: 'Familia Rodríguez',
      description: 'Grupo familiar residente en Lima',
      status: 'Activo',
      createdAt: new Date('2024-01-10'),
    },
    {
      id: '3',
      name: 'Familia Pérez',
      description: 'Familia ampliada',
      status: 'Inactivo',
      createdAt: new Date('2024-01-05'),
    },
  ];

  private mockMembers: { [key: string]: FamilyMember[] } = {
    '1': [
      {
        id: '1-1',
        familyGroupId: '1',
        fullName: 'Carlos García',
        relationship: 'Padre',
        status: 'Activo',
      },
      {
        id: '1-2',
        familyGroupId: '1',
        fullName: 'Rosa García',
        relationship: 'Madre',
        status: 'Activo',
      },
      {
        id: '1-3',
        familyGroupId: '1',
        fullName: 'Juan García',
        relationship: 'Hijo',
        status: 'Activo',
      },
    ],
    '2': [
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
    ],
    '3': [],
  };

  constructor() {
    this.familyGroups.next(this.mockData);
  }

  getFamilyGroups(): Observable<FamilyGroup[]> {
    return this.familyGroups.asObservable();
  }

  getFamilyGroupById(id: string): Observable<FamilyGroup> {
    return new Observable((observer) => {
      const group = this.mockData.find((g) => g.id === id);
      if (group) {
        observer.next(group);
        observer.complete();
      } else {
        observer.error({
          message: 'Grupo familiar no encontrado',
        });
      }
    });
  }

  getFamilyMembers(groupId: string): Observable<FamilyMember[]> {
    return of(this.mockMembers[groupId] || []);
  }

  createFamilyGroup(group: FamilyGroup): Observable<FamilyGroup> {
    return new Observable((observer) => {
      const existingGroup = this.mockData.find(
        (g) => g.name.toLowerCase() === group.name.toLowerCase()
      );

      if (existingGroup) {
        observer.error({
          message: 'Ya existe un grupo familiar con ese nombre',
        });
        return;
      }

      const newGroup: FamilyGroup = {
        id: Date.now().toString(),
        name: group.name,
        description: group.description || '',
        status: 'Activo',
        createdAt: new Date(),
      };

      this.mockData.push(newGroup);
      this.mockMembers[newGroup.id!] = [];
      this.familyGroups.next([...this.mockData]);

      observer.next(newGroup);
      observer.complete();
    });
  }

  updateFamilyGroupStatus(id: string, status: 'Activo' | 'Inactivo'): Observable<FamilyGroup> {
    return new Observable((observer) => {
      const group = this.mockData.find((g) => g.id === id);

      if (!group) {
        observer.error({
          message: 'Grupo familiar no encontrado',
        });
        return;
      }

      group.status = status;
      this.familyGroups.next([...this.mockData]);

      observer.next(group);
      observer.complete();
    });
  }

  updateFamilyGroup(id: string, group: Partial<FamilyGroup>): Observable<FamilyGroup> {
    return new Observable((observer) => {
      const existingGroup = this.mockData.find((g) => g.id === id);

      if (!existingGroup) {
        observer.error({
          message: 'Grupo familiar no encontrado',
        });
        return;
      }

      if (group.name) {
        const duplicateGroup = this.mockData.find(
          (g) => g.id !== id && g.name.toLowerCase() === group.name!.toLowerCase()
        );

        if (duplicateGroup) {
          observer.error({
            message: 'Ya existe un grupo familiar con ese nombre',
          });
          return;
        }

        existingGroup.name = group.name;
      }

      if (group.description !== undefined) {
        existingGroup.description = group.description;
      }

      this.familyGroups.next([...this.mockData]);

      observer.next(existingGroup);
      observer.complete();
    });
  }

  validateFamilyGroupName(name: string, excludeId?: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!name || name.trim() === '') {
      errors.push('El nombre de la familia es obligatorio');
      return { isValid: false, errors };
    }

    if (name.length < 3) {
      errors.push('El nombre de la familia debe tener al menos 3 caracteres');
    }

    if (name.length > 100) {
      errors.push('El nombre de la familia no puede superar los 100 caracteres');
    }

    const existingGroup = this.mockData.find(
      (g) => (!excludeId || g.id !== excludeId) && g.name.toLowerCase() === name.toLowerCase()
    );

    if (existingGroup) {
      errors.push('Ya existe un grupo familiar con ese nombre');
    }

    return { isValid: errors.length === 0, errors };
  }

  addFamilyMember(groupId: string, member: Partial<FamilyMember>): Observable<FamilyMember> {
    return new Observable((observer) => {
      const group = this.mockData.find((g) => g.id === groupId);

      if (!group) {
        observer.error({
          message: 'Grupo familiar no encontrado',
        });
        return;
      }

      const newMember: FamilyMember = {
        id: `${groupId}-${Date.now()}`,
        familyGroupId: groupId,
        fullName: member.fullName || '',
        relationship: member.relationship || '',
        status: member.status || 'Activo',
      };

      if (!this.mockMembers[groupId]) {
        this.mockMembers[groupId] = [];
      }

      this.mockMembers[groupId].push(newMember);

      observer.next(newMember);
      observer.complete();
    });
  }
}
