import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar';
import { ToolbarComponent } from '../toolbar/toolbar';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SidebarComponent, ToolbarComponent],
  template: `
    <div class="flex h-screen w-screen">
      <app-sidebar />
      <div class="flex flex-col flex-1 overflow-hidden">
        <app-toolbar />
        <main class="flex-1 overflow-hidden">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class MainLayoutComponent {}
