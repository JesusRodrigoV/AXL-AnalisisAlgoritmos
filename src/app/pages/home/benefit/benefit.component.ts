import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Benefits } from '../home.component';


@Component({
  selector: 'app-benefit',
  imports: [],
  templateUrl: './benefit.component.html',
  styleUrl: './benefit.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BenefitComponent {
  readonly benefit = input.required<Benefits>();
}
