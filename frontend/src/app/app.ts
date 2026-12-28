import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Shell } from './shell/shell';

@Component({
  selector: 'ml-root',
  imports: [RouterOutlet, Shell],
  template: '<ml-shell><router-outlet /></ml-shell>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
