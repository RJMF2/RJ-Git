import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon-button',
  template: `
    <button
      [class]="'flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 ' +
        (active() ? 'bg-bg-hover text-accent' : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover')"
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
