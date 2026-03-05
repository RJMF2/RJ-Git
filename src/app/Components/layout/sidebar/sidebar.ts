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
            [iconPath]="item.icon"
            [tooltip]="item.tooltip"
            [active]="isActive(item.path)" />
        </a>
      }

      <!-- Conflict nav (only when conflicts exist) -->
      @if (hasConflicts()) {
        <a routerLink="/conflicts">
          <app-icon-button
            [iconPath]="conflictIcon"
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
          [iconPath]="settingsIcon"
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

  // Exclamation triangle icon path
  conflictIcon = 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z';

  settingsIcon = 'M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z';

  navItems: NavItem[] = [
    {
      path: '/repositories',
      tooltip: 'Repositories',
      icon: 'M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z',
    },
    {
      path: '/changes',
      tooltip: 'Changes',
      icon: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z',
    },
    {
      path: '/branches',
      tooltip: 'Branches',
      icon: 'M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z',
    },
  ];

  isActive(path: string): boolean {
    return this.router.url === path;
  }
}
