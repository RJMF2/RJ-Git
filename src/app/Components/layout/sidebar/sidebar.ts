import { Component, signal, effect } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IconButtonComponent } from '../../shared/icon-button/icon-button';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';
import { GitConflictService } from '../../../Services/git-conflict.service';
import { RepoService } from '../../../Services/repo.service';

interface NavItem {
  path: string;
  tooltip: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [IconButtonComponent, RouterLink, SvgIconComponent],
  template: `
    <aside class="flex flex-col items-center w-[72px] h-full bg-bg-secondary border-r border-border py-6 gap-4">
      <!-- Logo -->
      <div class="w-10 h-10 rounded-lg accent-gradient neon-pulse flex items-center justify-center mb-3 cursor-pointer">
        <app-svg-icon name="building" class="w-5 h-5 text-white" />
      </div>

      <!-- Glowing separator -->
      <div class="w-8 h-px bg-accent/30 shadow-[0_0_6px_rgba(168,85,247,0.3)] mb-1"></div>

      <!-- Nav items -->
      @for (item of navItems; track item.path) {
        <a [routerLink]="item.path">
          <app-icon-button
            [name]="item.icon"
            [tooltip]="item.tooltip"
            [active]="isActive(item.path)" />
        </a>
      }

      <!-- Conflict nav (only when conflicts exist) -->
      @if (hasConflicts()) {
        <a routerLink="/conflicts">
          <app-icon-button
            name="alert-triangle"
            tooltip="Conflicts"
            [active]="isActive('/conflicts')"
            class="text-amber-400" />
        </a>
      }

      <!-- Spacer -->
      <div class="flex-1"></div>

      <!-- Settings at bottom -->
      <a routerLink="/settings">
        <app-icon-button
          name="settings"
          tooltip="Settings"
          [active]="isActive('/settings')" />
      </a>
    </aside>
  `,
})
export class SidebarComponent {
  hasConflicts = signal(false);

  constructor(
    private router: Router,
    private conflictService: GitConflictService,
    private repoService: RepoService,
  ) {
    effect(() => {
      this.repoService.branchVersion();
      this.checkConflicts();
    });
  }

  private async checkConflicts(): Promise<void> {
    try {
      const state = await this.conflictService.getMergeState();
      this.hasConflicts.set(state.inProgress && state.conflictedFiles.length > 0);
    } catch {
      this.hasConflicts.set(false);
    }
  }

  navItems: NavItem[] = [
    { path: '/repositories', tooltip: 'Repositories', icon: 'folder' },
    { path: '/changes', tooltip: 'Changes', icon: 'file-document' },
    { path: '/branches', tooltip: 'Branches', icon: 'branch' },
  ];

  isActive(path: string): boolean {
    return this.router.url === path;
  }
}
