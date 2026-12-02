import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly document = inject(DOCUMENT);
  protected readonly darkTheme = signal(false);

  constructor() {
    try {
      this.darkTheme.set(this.document.defaultView?.localStorage.getItem('theme') === 'dark');
    } catch (error) {
      console.warn('No se pudo leer el tema guardado.', error);
    }
    this.applyTheme();
  }

  protected toggleTheme(): void {
    this.darkTheme.update((dark) => !dark);
    this.applyTheme();
    try {
      this.document.defaultView?.localStorage.setItem('theme', this.darkTheme() ? 'dark' : 'light');
    } catch (error) {
      console.warn('No se pudo guardar el tema seleccionado.', error);
    }
  }

  private applyTheme(): void {
    this.document.documentElement.setAttribute('data-bs-theme', this.darkTheme() ? 'dark' : 'light');
  }
}
