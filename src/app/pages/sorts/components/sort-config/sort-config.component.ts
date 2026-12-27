import {
  Component,
  ChangeDetectionStrategy,
  input,
  output
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

export type SortAlgorithm = 'selection' | 'insertion' | 'shell' | 'merge';
export type InputMode = 'auto' | 'manual';
export type SortOrder = 'asc' | 'desc';

@Component({
  selector: 'app-sort-config',
  standalone: true,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
],
  templateUrl: './sort-config.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./sort-config.component.scss'],
})
export class SortConfigComponent {
  readonly selectedAlgorithm = input<SortAlgorithm>('selection');
  readonly arraySize = input(20);
  readonly minValue = input(1);
  readonly maxValue = input(100);
  readonly hValue = input(10);
  readonly sortOrder = input<SortOrder>('asc');
  readonly inputMode = input<InputMode>('auto');
  readonly manualInput = input('');
  readonly isSorting = input(false);

  readonly selectedAlgorithmChange = output<SortAlgorithm>();
  readonly arraySizeChange = output<number>();
  readonly minValueChange = output<number>();
  readonly maxValueChange = output<number>();
  readonly hValueChange = output<number>();
  readonly sortOrderChange = output<SortOrder>();
  readonly inputModeChange = output<InputMode>();
  readonly manualInputChange = output<string>();
  readonly validationError = output<string>();

  sortOptions = [
    { value: 'asc', label: 'Menor a Mayor' },
    { value: 'desc', label: 'Mayor a Menor' },
  ];

  onAlgorithmChange(value: SortAlgorithm) {
    this.selectedAlgorithmChange.emit(value);
  }

  onInputModeChange(value: InputMode) {
    this.inputModeChange.emit(value);
  }

  onArraySizeChange(value: number) {
    this.arraySizeChange.emit(value);
  }

  onMinValueChange(value: number) {
    this.minValueChange.emit(value);
  }

  onMaxValueChange(value: number) {
    this.maxValueChange.emit(value);
  }

  onHValueChange(value: number) {
    this.hValueChange.emit(value);
  }

  onSortOrderChange(value: SortOrder) {
    this.sortOrderChange.emit(value);
  }

  onManualInputChange(value: string) {
    this.manualInputChange.emit(value);
  }

  validate(): boolean {
    if (this.minValue() >= this.maxValue()) {
      this.validationError.emit('El valor mínimo debe ser menor que el valor máximo');
      return false;
    }
    if (this.selectedAlgorithm() === 'shell') {
      if (this.hValue() <= 0 || this.hValue() > this.arraySize()) {
        this.validationError.emit('El valor de h debe ser mayor a 0 y menor o igual al tamaño del array');
        return false;
      }
    }
    return true;
  }

  parseManualValues(): number[] | null {
    const manualInput = this.manualInput();
    if (!manualInput.trim()) {
      this.validationError.emit('Por favor ingrese valores');
      return null;
    }

    const values = manualInput
      .split(',')
      .map((val) => val.trim())
      .filter((val) => val !== '');

    if (values.length === 0) {
      this.validationError.emit('Por favor ingrese al menos un valor');
      return null;
    }

    const numbers = values.map((v) => Number(v));
    if (numbers.some(isNaN)) {
      this.validationError.emit('Todos los valores deben ser números válidos');
      return null;
    }

    return numbers;
  }
}
