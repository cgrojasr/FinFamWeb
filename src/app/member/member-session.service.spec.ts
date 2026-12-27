import { TestBed } from '@angular/core/testing';
import { CookieService } from 'ngx-cookie-service';
import { vi } from 'vitest';
import { MemberSessionService } from './member-session.service';
import { MemberSession } from './services/family-member.service';

describe('MemberSessionService', () => {
  let service: MemberSessionService;
  let cookies: CookieService;
  const session: MemberSession = {
    id_familia_grupo: 1,
    familia_nombre: 'Familia García',
    id_familia_miembro: 7,
    miembro_nombre: 'Ana García',
    medios_financieros: [{ id_miembro_medio: 5, medio_nombre: 'Visa', fecha_cierre: 10 }],
    integrantes: [{ id_familia_miembro: 7, miembro_nombre: 'Ana García', participacion: 100 }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MemberSessionService);
    cookies = TestBed.inject(CookieService);
    service.clearSession();
  });

  afterEach(() => service.clearSession());

  it('stores the complete session for 24 hours and restores the selection', () => {
    const setCookie = vi.spyOn(cookies, 'set');
    const before = Date.now();
    service.setSession(session);
    const after = Date.now();

    expect(setCookie).toHaveBeenCalledOnce();
    const options = setCookie.mock.calls[0][2];
    expect(options).toMatchObject({ path: '/', sameSite: 'Lax' });
    if (typeof options !== 'object' || options === null || options instanceof Date) {
      throw new Error('Cookie options were not provided.');
    }
    expect(options.expires).toBeInstanceOf(Date);
    const expires = (options.expires as Date).getTime();
    expect(expires).toBeGreaterThanOrEqual(before + 24 * 60 * 60 * 1000);
    expect(expires).toBeLessThanOrEqual(after + 24 * 60 * 60 * 1000);
    expect(JSON.parse(cookies.get('sesion'))).toEqual(session);
    expect(service.getSession()).toEqual(session);
    expect(TestBed.inject(MemberSessionService).getSelection()).toEqual({
      familyGroupId: '1',
      familyGroupName: 'Familia García',
      memberId: '7',
      memberName: 'Ana García',
    });
  });

  it('removes a malformed session cookie', () => {
    cookies.set('sesion', '{"id_familia_grupo":1}', { path: '/' });

    expect(service.getSelection()).toBeNull();
    expect(cookies.check('sesion')).toBe(false);
  });

  it('expires the cookie after 24 hours', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      service.setSession(session);
      vi.advanceTimersByTime(24 * 60 * 60 * 1000 - 1000);
      expect(service.getSelection()).not.toBeNull();
      vi.advanceTimersByTime(1000);
      expect(service.getSelection()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects sessions that exceed the cookie size limit', () => {
    expect(() => service.setSession({ ...session, familia_nombre: 'x'.repeat(4096) })).toThrow();
    expect(cookies.check('sesion')).toBe(false);
  });
});
