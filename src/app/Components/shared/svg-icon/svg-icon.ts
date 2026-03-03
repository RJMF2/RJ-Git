import { Component, input } from '@angular/core';

@Component({
  selector: 'app-svg-icon',
  standalone: true,
  template: `<span
    class="inline-block w-full h-full"
    [style.mask-image]="'url(/assets/icons/' + name() + '.svg)'"
    [style.-webkit-mask-image]="'url(/assets/icons/' + name() + '.svg)'"
    style="mask-size: contain; -webkit-mask-size: contain;
           mask-repeat: no-repeat; -webkit-mask-repeat: no-repeat;
           mask-position: center; -webkit-mask-position: center;
           background-color: currentColor;">
  </span>`,
})
export class SvgIconComponent {
  name = input.required<string>();
}
