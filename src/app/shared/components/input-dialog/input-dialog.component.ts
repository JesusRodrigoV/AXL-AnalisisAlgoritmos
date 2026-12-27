import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface InputDialogData {
  title: string;
  label: string;
  defaultValue?: string;
}

@Component({
  selector: 'app-input-dialog',
  imports: [
    FormsModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h1 mat-dialog-title>{{ data.title }}</h1>
    <div mat-dialog-content>
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>{{ data.label }}</mat-label>
        <input
          matInput
          [(ngModel)]="value"
          (keydown.enter)="submit()"
          autofocus
        />
      </mat-form-field>
    </div>
    <div mat-dialog-actions>
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-button (click)="submit()">Aceptar</button>
    </div>
  `,
  styles: [`
    .full-width { width: 100%; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputDialogComponent {
  dialogRef = inject<MatDialogRef<InputDialogComponent>>(MatDialogRef);
  data = inject<InputDialogData>(MAT_DIALOG_DATA);

  value = this.data.defaultValue ?? '';

  submit(): void {
    this.dialogRef.close(this.value);
  }
}
