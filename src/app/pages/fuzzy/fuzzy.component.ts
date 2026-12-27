import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ProcesarDatosComponent } from './procesar-datos';
import { PageLayoutComponent } from '@app/shared/components/page-layout';

@Component({
  selector: 'app-fuzzy',
  imports: [ProcesarDatosComponent, PageLayoutComponent],
  templateUrl: './fuzzy.component.html',
  styleUrl: './fuzzy.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export default class FuzzyComponent {

}
