import { Component, input } from '@angular/core';
import { SvgIconComponent } from '../svg-icon/svg-icon';

@Component({
  selector: 'app-icon-button',
  imports: [SvgIconComponent],
  template: `
    <button
      [class]="'flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 border border-transparent ' +
        (active() ? 'bg-bg-hover text-accent border-accent/30 shadow-[0_0_12px_rgba(168,85,247,0.2)]' : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover hover:border-neon-purple/20 hover:shadow-[0_0_8px_rgba(168,85,247,0.15)]')"
      [title]="tooltip()">
      <app-svg-icon [name]="name()" class="w-5 h-5" />
    </button>
  `,
})
export class IconButtonComponent {
  name = input.required<string>();
  tooltip = input('');
  active = input(false);
}
