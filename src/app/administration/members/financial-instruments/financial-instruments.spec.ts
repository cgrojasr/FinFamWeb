import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { FinancialInstruments, FinancialInstrument } from './financial-instruments';
import { FamilyMember } from '../../group/services/family-group.service';
import { describe, it, expect, beforeEach } from 'vitest';

describe('FinancialInstruments', () => {
  let component: FinancialInstruments;
  let fixture: ComponentFixture<FinancialInstruments>;

  const mockFamilyMember: FamilyMember = {
    id: '1',
    fullName: 'Juan Rodríguez',
    relationship: 'Padre',
    status: 'Activo',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinancialInstruments, ReactiveFormsModule, NgbModule],
    }).compileComponents();

    fixture = TestBed.createComponent(FinancialInstruments);
    component = fixture.componentInstance;
    component.familyMember = mockFamilyMember;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load instruments on init', () => {
    expect(component.instrumentos.length).toBeGreaterThan(0);
  });

  it('should display credit card instrument', () => {
    const creditCard = component.instrumentos.find(
      (i) => i.tipo === 'TARJETA_CREDITO'
    );
    expect(creditCard?.nombreMedio).toBe('Visa Gold BCP');
    expect(creditCard?.diaCierre).toBe(21);
  });

  it('should display digital wallet instrument', () => {
    const wallet = component.instrumentos.find(
      (i) => i.tipo === 'BILLETERA_DIGITAL'
    );
    expect(wallet?.nombreMedio).toBe('Yape');
  });

  it('should open add form', () => {
    expect(component.showAddForm).toBeFalsy();
    component.openAddForm();
    expect(component.showAddForm).toBeTruthy();
  });

  it('should cancel add form', () => {
    component.openAddForm();
    expect(component.showAddForm).toBeTruthy();
    component.cancelAddForm();
    expect(component.showAddForm).toBeFalsy();
  });

  it('should validate required nombre field', () => {
    component.openAddForm();
    component.saveInstrument();
    expect(component.formErrors['nombreMedio']).toBeTruthy();
  });

  it('should validate required tipo field', () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Test Instrument',
    });
    component.saveInstrument();
    expect(component.formErrors['tipo']).toBeTruthy();
  });

  it('should validate dia cierre is required for credit card', () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Test Card',
      tipo: 'TARJETA_CREDITO',
    });
    component.saveInstrument();
    expect(component.formErrors['diaCierre']).toBeTruthy();
  });

  it('should validate dia cierre range (1-31)', () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Test Card',
      tipo: 'TARJETA_CREDITO',
      diaCierre: 35,
    });
    component.saveInstrument();
    expect(component.formErrors['diaCierre']).toContain(
      'El día de cierre debe estar entre 1 y 31'
    );
  });

  it('should save credit card instrument successfully', async () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Visa Infinite',
      tipo: 'TARJETA_CREDITO',
      diaCierre: 15,
    });

    let savedInstrument: FinancialInstrument | undefined = undefined;
    component.instrumentAdded.subscribe((instrument: FinancialInstrument) => {
      savedInstrument = instrument;
    });

    component.saveInstrument();
    await new Promise(resolve => setTimeout(resolve, 600));

    expect(savedInstrument).toBeTruthy();
    if (savedInstrument) {
      expect(savedInstrument.nombreMedio).toBe('Visa Infinite');
      expect(savedInstrument.tipo).toBe('TARJETA_CREDITO');
      expect(savedInstrument.diaCierre).toBe(15);
      expect(savedInstrument.estado).toBe('ACTIVO');
    }
  });

  it('should save debit card without dia cierre', async () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Mastercard Débito',
      tipo: 'TARJETA_DEBITO',
    });

    let savedInstrument: FinancialInstrument | undefined = undefined;
    component.instrumentAdded.subscribe((instrument: FinancialInstrument) => {
      savedInstrument = instrument;
    });

    component.saveInstrument();
    await new Promise(resolve => setTimeout(resolve, 600));

    expect(savedInstrument).toBeTruthy();
    if (savedInstrument) {
      expect(savedInstrument.nombreMedio).toBe('Mastercard Débito');
      expect(savedInstrument.tipo).toBe('TARJETA_DEBITO');
      expect(savedInstrument.diaCierre).toBeUndefined();
    }
  });

  it('should save digital wallet without dia cierre', async () => {
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'Google Pay',
      tipo: 'BILLETERA_DIGITAL',
    });

    let savedInstrument: FinancialInstrument | undefined = undefined;
    component.instrumentAdded.subscribe((instrument: FinancialInstrument) => {
      savedInstrument = instrument;
    });

    component.saveInstrument();
    await new Promise(resolve => setTimeout(resolve, 600));

    expect(savedInstrument).toBeTruthy();
    if (savedInstrument) {
      expect(savedInstrument.nombreMedio).toBe('Google Pay');
      expect(savedInstrument.tipo).toBe('BILLETERA_DIGITAL');
      expect(savedInstrument.diaCierre).toBeUndefined();
    }
  });

  it('should update instrument list after adding new instrument', async () => {
    const initialCount = component.instrumentos.length;
    component.openAddForm();
    component.instrumentForm.patchValue({
      nombreMedio: 'New Card',
      tipo: 'TARJETA_DEBITO',
    });

    component.saveInstrument();
    await new Promise(resolve => setTimeout(resolve, 600));

    expect(component.instrumentos.length).toBe(initialCount + 1);
  });

  it('should return correct instrument type label', () => {
    expect(component.getInstrumentTypeLabel('TARJETA_CREDITO')).toBe(
      'Tarjeta de Crédito'
    );
    expect(component.getInstrumentTypeLabel('TARJETA_DEBITO')).toBe(
      'Tarjeta de Débito'
    );
    expect(component.getInstrumentTypeLabel('BILLETERA_DIGITAL')).toBe(
      'Billetera Digital'
    );
  });

  it('should display dia cierre as "-" when not applicable', () => {
    const wallet = component.instrumentos.find(
      (i) => i.tipo === 'BILLETERA_DIGITAL'
    );
    if (wallet) {
      expect(component.getDiaCierreDisplay(wallet)).toBe('-');
    }
  });

  it('should return instrument count', () => {
    expect(component.getInstrumentCount()).toBe(2);
  });
});




