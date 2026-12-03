import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { throwError } from 'rxjs';
import { Start } from './start';
import { FamilyGroupService } from '../group/services/family-group.service';

describe('Start', () => {
  let component: Start;
  let fixture: ComponentFixture<Start>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Start],
    }).compileComponents();

    fixture = TestBed.createComponent(Start);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens and closes the registration modal from the page button', async () => {
    const element: HTMLElement = fixture.nativeElement;
    const button = element.querySelector<HTMLButtonElement>('.admin-header button')!;
    const modal = element.querySelector<HTMLElement>('app-register .modal')!;

    expect(modal.style.display).toBe('none');
    expect(element.querySelector('app-register .button-container')).toBeNull();

    button.click();
    await fixture.whenStable();
    expect(modal.style.display).toBe('block');
    expect(modal.classList.contains('show')).toBe(true);

    element.querySelector<HTMLButtonElement>('app-register .btn-close')!.click();
    await fixture.whenStable();
    expect(modal.style.display).toBe('none');
  });

  it('does not change a group when the status confirmation is cancelled', async () => {
    const element: HTMLElement = fixture.nativeElement;
    const card = Array.from(element.querySelectorAll<HTMLElement>('.family-card')).find((item) =>
      item.textContent?.includes('Familia García')
    )!;

    card.querySelector<HTMLButtonElement>('.btn-deactivate')!.click();
    await fixture.whenStable();

    expect(element.querySelector('[role="dialog"]')).not.toBeNull();
    expect(card.querySelector('.status-badge')?.textContent?.trim()).toBe('Activo');

    element.querySelector<HTMLButtonElement>('.modal.show .modal-footer .btn-secondary')!.click();
    await fixture.whenStable();

    expect(element.querySelector('[role="dialog"]')).toBeNull();
    expect(card.querySelector('.status-badge')?.textContent?.trim()).toBe('Activo');
  });

  it.each([
    ['Familia García', 'Activo', 'Inactivo', 'Grupo familiar inactivado correctamente'],
    ['Familia Pérez', 'Inactivo', 'Activo', 'Grupo familiar activado correctamente'],
  ])('confirms changing %s from %s to %s', async (name, initialStatus, nextStatus, message) => {
    const element: HTMLElement = fixture.nativeElement;
    const card = Array.from(element.querySelectorAll<HTMLElement>('.family-card')).find((item) =>
      item.textContent?.includes(name)
    )!;
    const actionClass = initialStatus === 'Activo' ? '.btn-deactivate' : '.btn-activate';

    card.querySelector<HTMLButtonElement>(actionClass)!.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.modal.show .modal-footer .btn-primary')!.click();
    await fixture.whenStable();

    expect(card.querySelector('.status-badge')?.textContent?.trim()).toBe(nextStatus);
    expect(card.querySelector<HTMLButtonElement>('.btn-action:last-child')?.textContent).toContain(
      nextStatus === 'Activo' ? 'Inactivar' : 'Activar'
    );
    expect(element.querySelector('.status-change-success')?.textContent).toContain(message);
    expect(element.querySelector('[role="dialog"]')).toBeNull();
  });

  it('keeps the original status and displays an error when the update fails', async () => {
    const service = TestBed.inject(FamilyGroupService);
    vi.spyOn(service, 'updateFamilyGroupStatus').mockReturnValue(
      throwError(() => new Error('No fue posible actualizar el grupo'))
    );
    const element: HTMLElement = fixture.nativeElement;
    const card = Array.from(element.querySelectorAll<HTMLElement>('.family-card')).find((item) =>
      item.textContent?.includes('Familia García')
    )!;

    card.querySelector<HTMLButtonElement>('.btn-deactivate')!.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.modal.show .modal-footer .btn-primary')!.click();
    await fixture.whenStable();

    expect(card.querySelector('.status-badge')?.textContent?.trim()).toBe('Activo');
    expect(element.querySelector('[role="dialog"]')).not.toBeNull();
    expect(element.querySelector('.modal.show .alert-danger')?.textContent).toContain(
      'No fue posible actualizar el grupo'
    );
  });
});

