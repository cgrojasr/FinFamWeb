import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { vi } from 'vitest';
import { MembersRegister } from './register';
import { FamilyGroupService } from '../../group/services/family-group.service';
import { ToastrService } from 'ngx-toastr';

describe('MembersRegister', () => {
  let component: MembersRegister;
  let fixture: ComponentFixture<MembersRegister>;
  let mockFamilyGroupService: Partial<FamilyGroupService>;
  let mockToastrService: Partial<ToastrService>;
  let mockNgbModal: Partial<NgbModal>;

  beforeEach(async () => {
    mockFamilyGroupService = {
      addFamilyMember: vi.fn(),
    };
    mockToastrService = {
      success: vi.fn(),
      error: vi.fn(),
    };
    mockNgbModal = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [MembersRegister, ReactiveFormsModule],
      providers: [
        { provide: FamilyGroupService, useValue: mockFamilyGroupService },
        { provide: ToastrService, useValue: mockToastrService },
        { provide: NgbModal, useValue: mockNgbModal },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MembersRegister);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
