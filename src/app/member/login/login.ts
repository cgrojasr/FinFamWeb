import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { take } from 'rxjs';
import {
  FamilyGroup,
} from '../../administration/group/services/family-group.service';
import { MemberSessionService } from '../member-session.service';
import { FamilyGroupService } from '../services/family-group.service';
import { FamilyMemberService } from '../services/family-member.service';

interface FamilyGroupOption extends FamilyGroup {
  memberCount: number;
}

@Component({
  imports: [CommonModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  familyGroups: FamilyGroupOption[] = [];
  selectedGroup: FamilyGroupOption | null = null;
  members: Array<{ id: string; fullName: string }> = [];
  selectedMemberId: string | null = null;
  isLoadingGroups = true;
  isLoadingMembers = false;
  isLoadingSession = false;
  isSessionReady = false;
  isEntering = false;
  errorMessage = '';
  private memberLoadRequestId = 0;
  private sessionRequestId = 0;
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private familyGroupService: FamilyGroupService,
    private familyMemberService: FamilyMemberService,
    private memberSessionService: MemberSessionService,
    private router: Router,
    private changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadFamilyGroups();
  }

  selectGroup(group: FamilyGroupOption): void {
    if (!group.id) {
      this.errorMessage = 'No se pudo identificar el grupo familiar seleccionado.';
      return;
    }

    this.selectedGroup = group;
    this.sessionRequestId++;
    this.memberSessionService.clearSession();
    this.isLoadingSession = false;
    this.isSessionReady = false;
    this.members = [];
    this.selectedMemberId = null;
    this.isLoadingMembers = true;
    this.errorMessage = '';
    const requestId = ++this.memberLoadRequestId;

    this.familyMemberService
      .getFamilyMembers(group.id)
      .pipe(take(1))
      .subscribe({
        next: (members) => {
          if (requestId !== this.memberLoadRequestId) {
            return;
          }
          this.members = members.map((member) => ({
            id: String(member.id_familia_miembro),
            fullName: member.nombre,
          }));
          this.isLoadingMembers = false;
          this.changeDetector.markForCheck();
        },
        error: () => {
          if (requestId !== this.memberLoadRequestId) {
            return;
          }
          this.isLoadingMembers = false;
          this.errorMessage = 'No se pudieron cargar los integrantes. Inténtalo nuevamente.';
          this.changeDetector.markForCheck();
        },
      });
  }

  selectMember(memberId: string): void {
    const groupId = Number(this.selectedGroup?.id);
    const numericMemberId = Number(memberId);
    if (
      !Number.isInteger(groupId) || groupId <= 0 ||
      !Number.isInteger(numericMemberId) || numericMemberId <= 0 ||
      !this.members.some((member) => member.id === memberId)
    ) {
      this.errorMessage = 'No se pudo identificar el integrante seleccionado.';
      return;
    }

    const requestId = ++this.sessionRequestId;
    this.memberSessionService.clearSession();
    this.selectedMemberId = memberId;
    this.isSessionReady = false;
    this.isLoadingSession = true;
    this.errorMessage = '';

    this.familyMemberService.getSession(groupId, numericMemberId)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          if (requestId !== this.sessionRequestId) {
            return;
          }
          try {
            if (session.id_familia_grupo !== groupId || session.id_familia_miembro !== numericMemberId) {
              throw new Error('La sesión no corresponde al integrante seleccionado.');
            }
            this.memberSessionService.setSession(session);
            this.isSessionReady = true;
          } catch (error: unknown) {
            this.selectedMemberId = null;
            this.errorMessage = error instanceof Error
              ? `No se pudo guardar la sesión. ${error.message}`
              : 'No se pudo guardar la sesión. Inténtalo nuevamente.';
          }
          this.isLoadingSession = false;
          this.changeDetector.markForCheck();
        },
        error: () => {
          if (requestId !== this.sessionRequestId) {
            return;
          }
          this.selectedMemberId = null;
          this.isLoadingSession = false;
          this.errorMessage = 'No se pudo obtener la sesión. Inténtalo nuevamente.';
          this.changeDetector.markForCheck();
        },
      });
  }

  async enter(): Promise<void> {
    const member = this.members.find((item) => item.id === this.selectedMemberId);
    if (!this.selectedGroup?.id || !member?.id || !this.isSessionReady) {
      return;
    }

    this.isEntering = true;
    const navigated = await this.router.navigate(['/usuario/inicio']);
    if (!navigated) {
      this.isEntering = false;
      this.errorMessage = 'No se pudo abrir el menú de usuario. Inténtalo nuevamente.';
    }
  }

  private loadFamilyGroups(): void {
    this.familyGroupService
      .getActiveFamilyGroups()
      .pipe(take(1))
      .subscribe({
        next: (groups) => {
          this.familyGroups = groups.map((group) => ({
            id: String(group.id_familia_grupo),
            name: group.nombre,
            status: 'Activo',
            memberCount: group.cantidad,
          }));
          this.isLoadingGroups = false;
          this.changeDetector.markForCheck();
        },
        error: () => {
          this.isLoadingGroups = false;
          this.errorMessage = 'No se pudieron cargar los grupos familiares. Inténtalo nuevamente.';
          this.changeDetector.markForCheck();
        },
      });
  }
}
