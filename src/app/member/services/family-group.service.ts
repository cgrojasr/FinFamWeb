import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface ActiveFamilyGroup {
  id_familia_grupo: number;
  nombre: string;
  cantidad: number;
}

@Injectable({
  providedIn: 'root',
})
export class FamilyGroupService {
  private readonly endpoint = '/api/FamiliaGrupo/listar_activos';

  constructor(private http: HttpClient) {}

  getActiveFamilyGroups(): Observable<ActiveFamilyGroup[]> {
    return this.http.get<ActiveFamilyGroup[]>(this.endpoint);
  }
}
