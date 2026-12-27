import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { FamilyMember } from '../../administration/group/services/family-group.service';

export interface RegisterExpenseRequest {
  familiarId: string;
  tipoGasto: 'PERSONAL' | 'FAMILIAR';
  medioFinancieroId: string;
  categoria: string;
  fechaGasto: string;
  concepto: string;
  monto: number;
  compraEnCuotas: boolean;
  cantidadCuotas?: number;
  participantes: Array<{
    familiarId: string;
    porcentaje: number;
  }>;
}

export interface RegisterExpenseResponse {
  id: string;
  periodoFinanciero: string;
  mensaje: string;
}

@Injectable({
  providedIn: 'root',
})
export class ExpenseService {
  constructor(private http: HttpClient) {}

  getFamilyMembers(groupId: string): Observable<FamilyMember[]> {
    return this.http.get<FamilyMember[]>(
      `/api/grupos-familiares/${encodeURIComponent(groupId)}/integrantes`,
    );
  }

  registerExpense(expense: RegisterExpenseRequest): Observable<RegisterExpenseResponse> {
    return this.http.post<RegisterExpenseResponse>('/api/gastos', expense);
  }
}
