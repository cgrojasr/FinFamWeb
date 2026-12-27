import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface FamilyMemberResponse {
  id_familia_miembro: number;
  nombre: string;
}

export interface MemberSession {
  id_familia_grupo: number;
  familia_nombre: string;
  id_familia_miembro: number;
  miembro_nombre: string;
  medios_financieros: Array<{
    id_miembro_medio: number;
    medio_nombre: string;
    fecha_cierre: number | null;
  }>;
  integrantes: Array<{
    id_familia_miembro: number;
    miembro_nombre: string;
    participacion: number;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class FamilyMemberService {
  constructor(private http: HttpClient) {}

  getFamilyMembers(groupId: string): Observable<FamilyMemberResponse[]> {
    return this.http.get<FamilyMemberResponse[]>('/api/FamiliaMiembro/listarporgrupo', {
      params: { id_familia_grupo: groupId },
    });
  }

  getSession(groupId: number, memberId: number): Observable<MemberSession> {
    return this.http.post<MemberSession>('/api/FamiliaMiembro/sesion', {
      id_familia_grupo: groupId,
      id_familia_miembro: memberId,
    });
  }
}
