import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { RouterModule } from '@angular/router';
import { RouteCard } from '../home.component';

@Component({
  selector: 'app-feature',
  standalone: true,
  imports: [
    MatCardModule,
    MatButtonModule,
    RouterModule
],
  templateUrl: './feature.component.html',
  styleUrl: './feature.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeatureComponent {
  readonly feature = input.required<RouteCard>();
}
