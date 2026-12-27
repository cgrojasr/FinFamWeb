import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { FinancialInstrument } from '../../administration/members/financial-instruments/financial-instruments';

export interface RegisterIncomeRequest {
  familiarId: string;
  medioFinancieroId: string;
  fechaIngreso: string;
  concepto: string;
  monto: number;
}

export interface RegisterIncomeResponse {
  id: string;
  periodoFinanciero: string;
  mensaje: string;
}

@Injectable({
  providedIn: 'root',
})
export class IncomeService {
  constructor(private http: HttpClient) {}

  getFinancialInstruments(memberId: string): Observable<FinancialInstrument[]> {
    return this.http.get<FinancialInstrument[]>(
      `/api/familiares/${encodeURIComponent(memberId)}/medios-financieros`,
    );
  }

  registerIncome(income: RegisterIncomeRequest): Observable<RegisterIncomeResponse> {
    return this.http.post<RegisterIncomeResponse>('/api/ingresos', income);
  }
}
