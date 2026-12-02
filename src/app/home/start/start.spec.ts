import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Start } from './start';

describe('Start', () => {
  let component: Start;
  let fixture: ComponentFixture<Start>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Start],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Start);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows both access cards with descriptions, icons and links', () => {
    expect(component).toBeTruthy();
    const cards = fixture.nativeElement.querySelectorAll('a.access-card') as NodeListOf<HTMLAnchorElement>;
    expect(cards.length).toBe(2);
    expect(cards[0].querySelector('h2')?.textContent).toContain('Administrador');
    expect(cards[0].querySelector('p')?.textContent).toContain('gestiona');
    expect(cards[0].getAttribute('href')).toBe('/admin');
    expect(cards[1].querySelector('h2')?.textContent).toContain('Usuario');
    expect(cards[1].querySelector('p')?.textContent).toContain('ingresos y gastos');
    expect(cards[1].getAttribute('href')).toBe('/usuario');
    for (const card of cards) {
      expect(card.querySelector('svg')).toBeTruthy();
      expect(card.querySelector('.access-button')?.textContent).toContain('Ingresar');
    }
  });
});
