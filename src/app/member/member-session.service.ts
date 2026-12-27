import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { MemberSession } from './services/family-member.service';

export interface MemberSelection {
  familyGroupId: string;
  familyGroupName: string;
  memberId: string;
  memberName: string;
}

@Injectable({ providedIn: 'root' })
export class MemberSessionService {
  private readonly cookieName = 'sesion';
  private readonly document = inject(DOCUMENT);

  constructor(private cookies: CookieService) {}

  setSession(session: MemberSession): void {
    if (!this.isMemberSession(session)) {
      throw new Error('La sesión recibida no es válida.');
    }
    const value = JSON.stringify(session);
    if (`${this.cookieName}=${encodeURIComponent(value)}`.length > 4096) {
      throw new Error('La sesión excede el tamaño permitido para una cookie.');
    }

    this.cookies.set(this.cookieName, value, {
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      path: '/',
      sameSite: 'Lax',
      secure: this.document.location.protocol === 'https:',
    });
    if (this.cookies.get(this.cookieName) !== value) {
      throw new Error('No se pudo guardar la cookie de sesión.');
    }
  }

  clearSession(): void {
    this.cookies.delete(this.cookieName, '/');
  }

  getSession(): MemberSession | null {
    let session: unknown;
    try {
      const value = this.cookies.get(this.cookieName);
      if (!value) {
        return null;
      }
      session = JSON.parse(value);
    } catch {
      this.clearSession();
      return null;
    }

    if (!this.isMemberSession(session)) {
      this.clearSession();
      return null;
    }

    return session;
  }

  getSelection(): MemberSelection | null {
    const session = this.getSession();
    if (!session) {
      return null;
    }

    return {
      familyGroupId: String(session.id_familia_grupo),
      familyGroupName: session.familia_nombre,
      memberId: String(session.id_familia_miembro),
      memberName: session.miembro_nombre,
    };
  }

  private isMemberSession(value: unknown): value is MemberSession {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const session = value as Partial<MemberSession>;
    return (
      Number.isInteger(session.id_familia_grupo) &&
      Number(session.id_familia_grupo) > 0 &&
      typeof session.familia_nombre === 'string' &&
      Number.isInteger(session.id_familia_miembro) &&
      Number(session.id_familia_miembro) > 0 &&
      typeof session.miembro_nombre === 'string' &&
      Array.isArray(session.medios_financieros) &&
      session.medios_financieros.every(
        (medio) =>
          medio !== null &&
          typeof medio === 'object' &&
          Number.isInteger(medio.id_miembro_medio) &&
          typeof medio.medio_nombre === 'string' &&
          (medio.fecha_cierre === null || typeof medio.fecha_cierre === 'number'),
      ) &&
      Array.isArray(session.integrantes) &&
      session.integrantes.every(
        (integrante) =>
          integrante !== null &&
          typeof integrante === 'object' &&
          Number.isInteger(integrante.id_familia_miembro) &&
          typeof integrante.miembro_nombre === 'string' &&
          typeof integrante.participacion === 'number',
      )
    );
  }
}
