import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ProcesarLaplaceComponent } from './procesar-laplace';
import { PageLayoutComponent } from '@app/shared/components/page-layout';

@Component({
  selector: 'app-laplace',
  imports: [ProcesarLaplaceComponent, PageLayoutComponent],
  templateUrl: './laplace.component.html',
  styleUrl: './laplace.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export default class LaplaceComponent {

}
