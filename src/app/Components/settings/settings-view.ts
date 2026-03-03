import { Component } from '@angular/core';
import { SvgIconComponent } from '../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-settings-view',
  imports: [SvgIconComponent],
  template: `
    <div class="flex items-center justify-center h-full">
      <div class="text-center">
        <app-svg-icon name="settings" class="w-16 h-16 mx-auto text-text-secondary/30 mb-4" />
        <h2 class="text-lg font-semibold text-text-primary mb-1">Settings</h2>
        <p class="text-sm text-text-secondary">Configure your application preferences</p>
      </div>
    </div>
  `,
})
export class SettingsViewComponent {}
