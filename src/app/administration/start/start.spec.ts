import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Start } from './start';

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
});

