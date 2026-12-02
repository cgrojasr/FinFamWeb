import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';

export interface FamilyGroup {
  id?: string;
  name: string;
  description?: string;
  status: 'Activo' | 'Inactivo';
  createdAt?: Date;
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

  constructor() {
    this.familyGroups.next(this.mockData);
  }

  getFamilyGroups(): Observable<FamilyGroup[]> {
    return this.familyGroups.asObservable();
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

  validateFamilyGroupName(name: string): {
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
      (g) => g.name.toLowerCase() === name.toLowerCase()
    );

    if (existingGroup) {
      errors.push('Ya existe un grupo familiar con ese nombre');
    }

    return { isValid: errors.length === 0, errors };
  }
}
