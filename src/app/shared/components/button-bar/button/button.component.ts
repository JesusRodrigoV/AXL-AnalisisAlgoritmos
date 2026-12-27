
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-button',
  imports: [MatButtonModule, MatTooltipModule],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  readonly label = input<string>('');
  readonly iconClass = input('');
  readonly text = input('');
  readonly active = input.required<boolean>();
  readonly clicked = output<void>();

  onClick(): void {
    this.clicked.emit();
  }
  get iconClasses(): string {
    return `bx ${this.iconClass()}`;
  }
}
