import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, PLATFORM_ID, inject, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SortService, SortContext } from '@app/services/sort/sort.service';
import { SortChartService } from '@app/services/sort/sort-chart.service';
import { ArrayFileService } from '@app/services/sort/array-file.service';
import { HelpButtonComponent } from '@app/shared/components/help-button';
import { PageLayoutComponent } from '@app/shared/components/page-layout';
import { InputDialogComponent } from '@app/shared/components/input-dialog';
import {
  SortConfigComponent,
  SortAlgorithm,
  SortOrder,
  InputMode,
} from './components/sort-config';
import { SortControlsComponent } from './components/sort-controls';
import { SORTS_HELP_CONTENT } from './sorts-help.data';

@Component({
  selector: 'app-sorts',
  standalone: true,
  imports: [
    MatCardModule,
    MatSnackBarModule,
    HelpButtonComponent,
    PageLayoutComponent,
    SortConfigComponent,
    SortControlsComponent
],
  templateUrl: './sorts.component.html',
  styleUrl: './sorts.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SortsComponent implements OnInit, OnDestroy {
  private sortService = inject(SortService);
  private chartService = inject(SortChartService);
  private fileService = inject(ArrayFileService);
  private platformId = inject<Object>(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly chartContainer = viewChild.required<ElementRef>('chartContainer');

  helpContent = SORTS_HELP_CONTENT;

  arrayData: number[] = [];
  originalArray: number[] = [];
  isSorting = false;
  isPaused = false;
  executionTime = 0;
  speedMultiplier = 1;

  selectedAlgorithm: SortAlgorithm = 'selection';
  inputMode: InputMode = 'auto';
  manualInput = '';
  arraySize = 20;
  minValue = 1;
  maxValue = 100;
  hValue = 10;
  sortOrder: SortOrder = 'asc';

  private startTime = 0;
  private totalPausedTime = 0;
  private sortCtx: SortContext | null = null;
  private rafId = 0;
  private pendingStep: { arr: number[]; i: number; j: number } | null = null;

  ngOnInit() {}

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.chartService.initChart(this.chartContainer().nativeElement);
    }
  }

  // --- Config handlers ---

  onAlgorithmChange(algorithm: SortAlgorithm) {
    if (this.isSorting) this.cancelSort();
    this.selectedAlgorithm = algorithm;
    this.executionTime = 0;
    this.chartService.updateChart(this.arrayData, algorithm, this.sortOrder);
    this.cdr.detectChanges();
  }

  onInputModeChange(mode: InputMode) {
    this.inputMode = mode;
    this.arrayData = [];
    this.manualInput = '';
  }

  onArraySizeChange(size: number) {
    this.arraySize = size;
    if (this.inputMode === 'manual') this.manualInput = '';
  }

  onMinValueChange(val: number) { this.minValue = val; }
  onMaxValueChange(val: number) { this.maxValue = val; }
  onHValueChange(val: number) { this.hValue = val; }
  onSortOrderChange(order: SortOrder) { this.sortOrder = order; }
  onManualInputChange(val: string) { this.manualInput = val; }
  onSpeedChange(speed: number) { this.speedMultiplier = speed; }

  onValidationError(msg: string) {
    this.snackBar.open(msg, 'Cerrar', { duration: 3000 });
  }

  // --- Array generation ---

  generateArray() {
    if (this.isSorting) this.cancelSort();

    if (this.inputMode === 'auto') {
      this.arrayData = this.sortService.generarArray(
        this.arraySize, this.minValue, this.maxValue,
      );
    } else {
      const parsed = this.parseManualValues();
      if (!parsed) return;
      this.arrayData = parsed;
    }

    this.originalArray = [...this.arrayData];
    this.executionTime = 0;
    this.chartService.updateChart(
      this.arrayData, this.selectedAlgorithm, this.sortOrder,
    );
    this.cdr.detectChanges();
  }

  private parseManualValues(): number[] | null {
    if (!this.manualInput.trim()) {
      this.snackBar.open('Por favor ingrese valores', 'Cerrar', { duration: 3000 });
      return null;
    }
    const numbers = this.manualInput
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .map(Number);
    if (numbers.some(isNaN)) {
      this.snackBar.open('Todos los valores deben ser números válidos', 'Cerrar', { duration: 3000 });
      return null;
    }
    return numbers;
  }

  // --- Sort execution ---

  async startSort() {
    if (this.arrayData.length === 0) {
      this.snackBar.open('Primero genera un array', 'Cerrar', { duration: 3000 });
      return;
    }

    if (this.isSorting && this.isPaused) {
      this.resumeSort();
      return;
    }

    if (this.isSorting) return;

    this.isSorting = true;
    this.isPaused = false;
    this.executionTime = 0;
    this.arrayData = [...this.originalArray];
    this.chartService.updateChart(
      this.arrayData, this.selectedAlgorithm, this.sortOrder,
    );

    this.sortCtx = {
      cancelled: false,
      paused: false,
      speedMultiplier: this.speedMultiplier,
      onStep: (arr, i, j) => this.onSortStep(arr, i, j),
    };

    this.startTime = performance.now();

    try {
      switch (this.selectedAlgorithm) {
        case 'selection':
          await this.sortService.selectionSort(
            this.arrayData, this.sortOrder, this.sortCtx,
          );
          break;
        case 'insertion':
          await this.sortService.insertionSort(
            this.arrayData, this.sortOrder, this.sortCtx,
          );
          break;
        case 'shell':
          await this.sortService.shellSort(
            this.arrayData, this.hValue, this.sortOrder, this.sortCtx,
          );
          break;
        case 'merge':
          await this.sortService.mergeSort(
            this.arrayData, this.sortOrder, this.sortCtx,
          );
          break;
      }

      if (!this.sortCtx.cancelled) {
        this.executionTime = performance.now() - this.startTime - this.totalPausedTime;
        this.chartService.updateChart(
          this.arrayData, this.selectedAlgorithm, this.sortOrder,
        );
      }
    } catch (error) {
      console.error('Error durante el ordenamiento:', error);
    } finally {
      this.isSorting = false;
      this.isPaused = false;
      this.sortCtx = null;
      cancelAnimationFrame(this.rafId);
      this.pendingStep = null;
      this.cdr.detectChanges();
    }
  }

  private onSortStep(arr: number[], i: number, j: number) {
    this.arrayData = arr;
    this.executionTime = performance.now() - this.startTime - this.totalPausedTime;

    if (this.speedMultiplier >= 5) {
      this.pendingStep = { arr, i, j };
      if (!this.rafId) {
        this.rafId = requestAnimationFrame(() => {
          this.rafId = 0;
          if (this.pendingStep) {
            this.chartService.updateChart(
              this.pendingStep.arr, this.selectedAlgorithm, this.sortOrder,
              this.pendingStep.i, this.pendingStep.j,
            );
            this.pendingStep = null;
          }
          this.cdr.detectChanges();
        });
      }
    } else {
      this.chartService.updateChart(
        arr, this.selectedAlgorithm, this.sortOrder, i, j,
      );
      this.cdr.detectChanges();
    }
  }

  togglePause() {
    if (!this.isSorting || !this.sortCtx) return;
    this.isPaused = !this.isPaused;
    this.sortCtx.paused = this.isPaused;
    if (this.isPaused) {
      this.totalPausedTime += performance.now() - this.startTime;
    }
  }

  private resumeSort() {
    if (!this.sortCtx) return;
    this.startTime = performance.now();
    this.isPaused = false;
    this.sortCtx.paused = false;
  }

  private cancelSort() {
    if (this.sortCtx) this.sortCtx.cancelled = true;
    this.isSorting = false;
    this.isPaused = false;
    this.sortCtx = null;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.pendingStep = null;
  }

  clearSort() {
    this.cancelSort();
    this.arrayData = [];
    this.originalArray = [];
    this.executionTime = 0;
    this.totalPausedTime = 0;
    this.chartService.updateChart([], this.selectedAlgorithm, this.sortOrder);
    this.cdr.detectChanges();
  }

  // --- File I/O ---

  async importFile(file: File) {
    try {
      const numbers = await this.fileService.importFromFile(file);
      this.arrayData = numbers;
      this.originalArray = [...numbers];
      this.arraySize = numbers.length;
      this.inputMode = 'manual';
      this.manualInput = numbers.join(', ');
      this.executionTime = 0;
      this.chartService.updateChart(
        this.arrayData, this.selectedAlgorithm, this.sortOrder,
      );
      this.cdr.detectChanges();
    } catch (error) {
      this.snackBar.open('Error al leer el archivo: ' + (error as Error).message, 'Cerrar', { duration: 4000 });
    }
  }

  exportFile(format: 'json' | 'txt') {
    if (!this.arrayData.length) return;
    const dialogRef = this.dialog.open(InputDialogComponent, {
      width: '300px',
      data: { title: 'Exportar arreglo', label: 'Nombre del archivo (sin extensión)', defaultValue: 'arreglo' },
    });
    dialogRef.afterClosed().subscribe((name) => {
      if (name !== undefined && name.trim()) {
        this.fileService.exportToFile(this.arrayData, format, name.trim());
      }
    });
  }

  ngOnDestroy() {
    this.cancelSort();
    this.chartService.disposeChart();
  }
}
