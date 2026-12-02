import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FamilyGroupService, FamilyGroup } from '../group/services/family-group.service';
import { Register } from '../group/register/register';

@Component({
  imports: [CommonModule, FormsModule, Register],
  selector: 'app-administration-start',
  styleUrl: './start.css',
  templateUrl: './start.html',
})
export class Start implements OnInit {
  familyGroups: FamilyGroup[] = [];
  filteredGroups: FamilyGroup[] = [];
  searchTerm = '';
  sortBy: 'name' | 'createdAt' | 'status' = 'name';
  currentPage = 1;
  itemsPerPage = 12;
  totalPages = 1;
  Math = Math;

  constructor(private familyGroupService: FamilyGroupService) {}

  ngOnInit(): void {
    this.loadFamilyGroups();
    this.familyGroupService.getFamilyGroups().subscribe((groups) => {
      this.familyGroups = groups;
      this.applyFiltersAndSort();
    });
  }

  loadFamilyGroups(): void {
    this.familyGroupService.getFamilyGroups().subscribe((groups) => {
      this.familyGroups = groups;
      this.applyFiltersAndSort();
    });
  }

  applyFiltersAndSort(): void {
    let filtered = this.familyGroups.filter((group) =>
      group.name.toLowerCase().includes(this.searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      if (this.sortBy === 'name') {
        return a.name.localeCompare(b.name);
      } else if (this.sortBy === 'createdAt') {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      } else if (this.sortBy === 'status') {
        return a.status.localeCompare(b.status);
      }
      return 0;
    });

    this.filteredGroups = filtered;
    this.totalPages = Math.ceil(filtered.length / this.itemsPerPage);
    this.currentPage = 1;
  }

  onSearch(): void {
    this.applyFiltersAndSort();
  }

  onSortChange(): void {
    this.applyFiltersAndSort();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  get paginatedGroups(): FamilyGroup[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredGroups.slice(start, end);
  }

  get pageNumbers(): number[] {
    const pages = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  onGroupCreated(): void {
    this.loadFamilyGroups();
  }

  viewGroup(group: FamilyGroup): void {
    console.log('Consultar:', group);
  }

  editGroup(group: FamilyGroup): void {
    console.log('Editar:', group);
  }

  toggleStatus(group: FamilyGroup): void {
    const newStatus = group.status === 'Activo' ? 'Inactivo' : 'Activo';
    if (group.id) {
      this.familyGroupService.updateFamilyGroupStatus(group.id, newStatus).subscribe(() => {
        this.loadFamilyGroups();
      });
    }
  }

  getFamiliarCount(group: FamilyGroup): number {
    return 0;
  }
}
