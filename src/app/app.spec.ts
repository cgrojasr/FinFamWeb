import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Start as AdministrationStart } from './administration/start/start';
import { Start as MemberStart } from './member/start/start';

describe('Access navigation', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  describe('Theme selection', () => {
    beforeEach(async () => {
      localStorage.removeItem('theme');
      await TestBed.configureTestingModule({
        imports: [App],
        providers: [provideRouter(routes)],
      }).compileComponents();
    });

    afterEach(() => {
      localStorage.removeItem('theme');
      document.documentElement.removeAttribute('data-bs-theme');
    });

    it('switches themes and restores the saved selection when the app is recreated', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;

      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
      button.click();
      fixture.detectChanges();
      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
      expect(localStorage.getItem('theme')).toBe('dark');
      expect(button.getAttribute('aria-pressed')).toBe('true');
      expect(button.textContent).toContain('modo claro');

      fixture.destroy();
      const restored = TestBed.createComponent(App);
      restored.detectChanges();
      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');

      const restoredButton = restored.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;
      restoredButton.click();
      restored.detectChanges();
      expect(localStorage.getItem('theme')).toBe('light');
      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
      expect(restoredButton.getAttribute('aria-pressed')).toBe('false');
    });

    it.each(['/admin', '/usuario'])('keeps the selected theme when navigating to %s', async (path) => {
      const fixture = TestBed.createComponent(App);
      const router = TestBed.inject(Router);
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement).click();

      await router.navigateByUrl(path);
      fixture.detectChanges();
      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
      expect(fixture.nativeElement.querySelector('.theme-toggle')?.textContent).toContain('modo claro');
    });
  });

  it.each([
    ['Ingresar como administrador', '/admin', AdministrationStart],
    ['Ingresar como usuario', '/usuario', MemberStart],
  ])('navigates from the home page using %s', async (label, path, destination) => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector(`a[aria-label="${label}"]`) as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe(path);
    link.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe(path);
    const outlet = fixture.debugElement.children.find((child) => child.injector.get(RouterOutlet, null));
    expect(outlet?.injector.get(RouterOutlet).component).toBeInstanceOf(destination);
  });
});
