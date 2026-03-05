import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon-button',
  template: `
    <button
      [class]="'flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 border border-transparent ' +
        (active() ? 'bg-bg-hover text-accent border-accent/30 shadow-[0_0_12px_rgba(168,85,247,0.2)]' : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover hover:border-neon-purple/20 hover:shadow-[0_0_8px_rgba(168,85,247,0.15)]')"
      [title]="tooltip()">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="iconPath()" />
      </svg>
    </button>
  `,
})
export class IconButtonComponent {
  iconPath = input.required<string>();
  tooltip = input('');
  active = input(false);
}
