import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatMenuModule } from '@angular/material/menu';

@Component({
  selector: 'app-sort-controls',
  standalone: true,
  imports: [MatButtonModule, MatButtonToggleModule, MatMenuModule],
  templateUrl: './sort-controls.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./sort-controls.component.scss'],
})
export class SortControlsComponent {
  readonly isSorting = input(false);
  readonly isArrayEmpty = input(true);
  readonly isPaused = input(false);
  readonly speedMultiplier = input(1);

  readonly generate = output<void>();
  readonly sort = output<void>();
  readonly clear = output<void>();
  readonly importFile = output<File>();
  readonly exportFile = output<'json' | 'txt'>();
  readonly speedChange = output<number>();

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.importFile.emit(input.files[0]);
      input.value = '';
    }
  }

  onSpeedChange(value: number) {
    this.speedChange.emit(value);
  }
}
