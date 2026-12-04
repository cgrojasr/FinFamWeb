import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MembersRegister } from './members';

describe('MembersRegister', () => {
  let component: MembersRegister;
  let fixture: ComponentFixture<MembersRegister>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MembersRegister],
    }).compileComponents();

    fixture = TestBed.createComponent(MembersRegister);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
