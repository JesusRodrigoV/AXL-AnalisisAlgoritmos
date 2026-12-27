import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  viewChild
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ModalContentComponent } from './modal-content';
import { InputDialogComponent } from '../input-dialog';
import { ButtonBarComponent } from '../button-bar';
import { FormsModule } from '@angular/forms';
import { Conexion, Nodo } from '@app/models';
import { CANVAS_COLORS } from '@app/shared/tokens/canvas-colors';
import { MatMenu, MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { ColorService } from '@app/services/color';
import { FileTransferService } from '@app/services/file-transfer';
import { GraphStoreService } from '@app/shared/services/graph-store.service';
import { GraphRenderer } from '@app/shared/services/graph-renderer.service';
import { ExportModalComponent } from '../export-modal';
import {
  puntoCercaDeLinea,
  puntoCercaDeCurva,
  puntoCercaDeBucle,
  puntoEnNodoOMenos,
} from '@app/shared/services/graph-geometry';

@Component({
  selector: 'app-my-canvas',
  imports: [
    MatButtonModule,
    ButtonBarComponent,
    FormsModule,
    MatMenuModule,
    MatSnackBarModule,
  ],
  templateUrl: './my-canvas.component.html',
  styleUrl: './my-canvas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyCanvasComponent {
  private cdr: ChangeDetectorRef = inject(ChangeDetectorRef);
  private colorService: ColorService = inject(ColorService);
  private fileTransfer = inject(FileTransferService);
  readonly store = inject(GraphStoreService);
  private renderer = inject(GraphRenderer);
  private snackBar = inject(MatSnackBar);

  canvasWidth: number = 0;
  canvasHeight: number = 0;

  readonly forceDirected = input<boolean>(false); // Para forzar conexiones dirigidas

  readonly canvasMenu = viewChild.required<MatMenu>('canvasMenu');
  readonly nodeMenu = viewChild.required<MatMenu>('nodeMenu');
  readonly connectionMenu = viewChild.required<MatMenu>('connectionMenu');
  readonly menuTrigger = viewChild.required<MatMenuTrigger>('menuTrigger');
  menuPosition = { x: '0', y: '0' };
  selectedElement: {
    type: 'node' | 'connection' | 'canvas';
    data: any;
  } | null = null;

  readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('myCanvas');

  readonly canvasContainer = viewChild.required<ElementRef>('canvasContainer');
  readonly dialog = inject(MatDialog);
  modes: { [key: string]: boolean } = {
    move: false,
    delete: false,
    connect: false,
    add: false,
    edit: false,
  };
  modoConexion: boolean = false;
  arcoDirigido = false;
  peso = 0;
  mostrarModal = false;
  colorFondo: string = CANVAS_COLORS.background;
  private readonly NODO_RADIO_BASE: number = 30; // Radio base fijo para los nodos
  private radio: number = this.NODO_RADIO_BASE; // Radio actual que se usará para dibujar

  readonly actualizarMatriz = output<void>();
  readonly nodosActualizados = output<Nodo[]>();
  readonly conexionActualizada = output<Conexion[]>();

  // Maneja el cambio de modo de la herramienta seleccionada
  onModeToggled(event: { id: string; active: boolean }) {
    Object.keys(this.modes).forEach((key) => {
      this.modes[key] = false;
    });

    this.modes[event.id] = event.active;
    this.store.limpiarSeleccion();

    const ctx = this.canvas().nativeElement?.getContext('2d');
    if (ctx) {
      this.dibujarNodo(ctx);
    }
    this.store.saveSnapshot();
  }

  // Crea un nuevo nodo en la posición donde se realizó doble clic
  dobleClickCanvas(event: MouseEvent): void {
    const canvas = <HTMLCanvasElement>event.target;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      this.store.addNodoAt(x, y, this.radio);
      this.dibujarNodo(ctx);
    }
  }

  // Maneja los eventos de clic en el canvas para diferentes modos (conexión, eliminación)
  clickCanvas(event: MouseEvent): void {
    const canvas = <HTMLCanvasElement>event.target;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (this.modes['connect']) {
        this.manejarConexion(x, y, ctx);
      } else if (this.modes['delete']) {
        this.manejarEliminacion(x, y, ctx);
      }
    }
  }

  // Gestiona la selección de nodos para crear conexiones entre ellos
  private manejarConexion(
    x: number,
    y: number,
    ctx: CanvasRenderingContext2D,
  ): void {
    const result = this.store.trySelectForConnection(x, y, true);
    if (!result || !result.found) {
      this.dibujarNodo(ctx);
      return;
    }

    if (result.desde === result.hasta && result.desde !== 0) {
      this.snackBar.open('No se puede conectar un nodo consigo mismo', 'Cerrar', { duration: 3000 });
      this.limpiarSeleccion();
      this.dibujarNodo(ctx);
      return;
    }

    if (!result.ready && result.desde !== 0) {
      this.snackBar.open('Ya existe una conexión entre estos nodos', 'Cerrar', { duration: 3000 });
      this.limpiarSeleccion();
      this.dibujarNodo(ctx);
      return;
    }

    if (result.ready) {
      this.showModal();
    }

    this.dibujarNodo(ctx);
    this.actualizarMatriz.emit();
    this.store.saveSnapshot();
  }

  // Elimina nodos y sus conexiones asociadas o elimina conexiones individuales
  private manejarEliminacion(
    x: number,
    y: number,
    ctx: CanvasRenderingContext2D,
  ): void {
    const nodoIndex = this.store.nodos().findIndex(
      (circulo) => puntoEnNodoOMenos(x, y, circulo.x, circulo.y, circulo.radio),
    );

    if (nodoIndex !== -1) {
      const nodoEliminado = this.store.nodos()[nodoIndex];
      this.store.removeNodo(nodoEliminado.contador);
    } else {
      const conexion = this.store.conexiones().find((c) => {
        const desde = this.store.nodos().find((n) => n.contador === c.desde);
        const hasta = this.store.nodos().find((n) => n.contador === c.hasta);
        if (desde && hasta) {
          return this.estaCercaDeConexion(
            x,
            y,
            desde.x,
            desde.y,
            hasta.x,
            hasta.y,
            c,
          );
        }
        return false;
      });

      if (conexion) {
        this.store.removeConexion(conexion.desde, conexion.hasta);
      }
    }
    this.dibujarNodo(ctx);
    this.actualizarMatriz.emit();
  }

  // Verifica si un punto (x,y) está cerca de una conexión, ya sea recta o curva
  private estaCercaDeConexion(
    x: number,
    y: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    conexion: { desde: number; hasta: number },
  ): boolean {
    // Si es una autoconexión (bucle)
    if (conexion.desde === conexion.hasta) {
      const nodo = this.store.nodos().find((n) => n.contador === conexion.desde);
      if (nodo) {
        const pesoX = nodo.x;
        const pesoY = nodo.y - nodo.radio * 2;
        const distanciaPeso = Math.sqrt(
          Math.pow(x - pesoX, 2) + Math.pow(y - pesoY, 2),
        );
        if (distanciaPeso <= 10) {
          return true;
        }
        return puntoCercaDeBucle(x, y, nodo.x, nodo.y, nodo.radio);
      }
      return false;
    }

    const bidireccional = this.store.conexiones().some(
      (c) => c.desde === conexion.hasta && c.hasta === conexion.desde,
    );
    if (bidireccional) {
      const controlX = (x1 + x2) / 2 + (y1 - y2) * 0.3;
      const controlY = (y1 + y2) / 2 + (x2 - x1) * 0.3;
      return puntoCercaDeCurva(x, y, x1, y1, controlX, controlY, x2, y2);
    }
    return puntoCercaDeLinea(x, y, x1, y1, x2, y2);
  }

  // Crea una nueva conexión entre dos nodos seleccionados
  confirmarConexion(datos: { peso: number; dirigido: boolean }) {
    const desde = this.store.primerNodoSeleccionado();
    const hasta = this.store.segundoNodoSeleccionado();
    if (desde !== null && hasta !== null) {
      const nuevaConexion = new Conexion(
        desde,
        hasta,
        datos.peso,
        this.forceDirected() ? true : datos.dirigido,
      );
      this.store.addConexion(nuevaConexion);

      const nodoOrigen = this.store.nodos().find(
        (n) => n.contador === desde,
      );
      if (nodoOrigen) {
        nodoOrigen.esOrigen = true;
      }
    }
    this.limpiarSeleccion();
    this.actualizarMatriz.emit();
  }

  cancelarConexion() {
    this.limpiarSeleccion();
  }

  //Limpia el estado de selección de nodos y actualiza el canvas
  private limpiarSeleccion() {
    this.store.limpiarSeleccion();
    this.mostrarModal = false;

    const ctx = this.canvas().nativeElement?.getContext('2d');
    if (ctx) {
      this.dibujarNodo(ctx);
    }
    this.actualizarMatriz.emit();
  }

  //Dibuja todos los nodos y conexiones en el canvas
  dibujarNodo(ctx: CanvasRenderingContext2D): void {
    const minDimension = Math.min(ctx.canvas.width, ctx.canvas.height);
    this.radio = Math.min(this.NODO_RADIO_BASE, minDimension / 20);
    this.radio = Math.max(this.radio, 20);

    this.renderer.clearAndFill(ctx, ctx.canvas, this.colorFondo);
    this.renderer.drawConnections(ctx, this.store.conexiones(), this.store.nodos(), 'curve');
    this.renderer.drawNodes(ctx, this.store.nodos(), (nodo) =>
      nodo.selected ? CANVAS_COLORS.nodeSelected : nodo.color
    );

    if (this.store.nodos().length > 0) {
      this.nodosActualizados.emit([...this.store.nodos()]);
    }
    if (this.store.conexiones().length > 0) {
      this.conexionActualizada.emit([...this.store.conexiones()]);
    }
    this.actualizarMatriz.emit();
  }
  // Cambia el color de fondo del canvas
  cambiarColorFondo(): void {
    this.colorService.cambiarColorFondo(
      this.canvas().nativeElement,
      this.colorFondo,
      (color: string) => {
        this.colorFondo = color;
        const ctx = this.canvas().nativeElement.getContext('2d');
        if (ctx) {
          this.dibujarNodo(ctx);
        }

        this.store.saveSnapshot();
      },
    );
  }
  //Cambiar el color de un nodo
  cambiarColorNodo(): void {
    if (this.selectedElement?.type === 'node') {
      this.colorService.cambiarColorNodo(this.selectedElement.data, () => {
        const ctx = this.canvas().nativeElement.getContext('2d');
        if (ctx) {
          this.dibujarNodo(ctx);
        }

        this.store.saveSnapshot();
      });
    }
  }

  // Abre un modal para configurar una nueva conexión
  showModal(): void {
    const dialogRef = this.dialog.open(ModalContentComponent, {
      height: '265px',
      width: '200px',
      data: {
        peso: this.peso,
        dirigido: this.forceDirected() ? true : this.arcoDirigido,
        showDirectedOption: !this.forceDirected(), // Ocultar opción si está forzado
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.confirmarConexion({
          peso: result.peso,
          dirigido: result.dirigido,
        });
      } else {
        this.cancelarConexion();
      }
    });
  }

  // Exporta el grafo actual a un archivo JSON
  async exportar(): Promise<void> {
    const dialogRef = this.dialog.open(ExportModalComponent, {
      width: '300px',
    });

    dialogRef.afterClosed().subscribe(async (result: 'json' | 'png') => {
      if (result === 'json' || result === 'png') {
        const ext = result === 'json' ? 'json' : 'png';
        const nameDialog = this.dialog.open(InputDialogComponent, {
          width: '300px',
          data: { title: 'Exportar grafo', label: 'Nombre del archivo (sin extensión)', defaultValue: 'grafo' },
        });
        nameDialog.afterClosed().subscribe(async (name) => {
          if (name !== undefined && name.trim()) {
            if (result === 'json') {
              await this.fileTransfer.exportJson(
                { nodos: this.store.nodos(), conexiones: this.store.conexiones() },
                `${name.trim()}.${ext}`,
              );
            } else {
              await this.fileTransfer.exportPng(this.canvas().nativeElement, `${name.trim()}.${ext}`);
            }
          }
        });
      }
    });
  }

  async importar(): Promise<void> {
    try {
      const raw = await this.fileTransfer.importJson();
      this.limpiarCanvas();
      this.store.importFromJSON(raw, this.radio);

      if (this.forceDirected()) {
        this.store.conexiones().forEach(c => c.dirigido = true);
      }

      this.actualizarMatriz.emit();
      setTimeout(() => {
        this.dibujar();
        this.actualizarMatriz.emit();
        this.cdr.detectChanges();
      }, 10);
    } catch (error) {
      console.error('Error al importar:', error);
    }
  }

  // Dibuja el grafo completo en el canvas
  dibujar(): void {
    this.actualizarMatriz.emit();
    const ctx = this.canvas().nativeElement.getContext('2d');
    if (!ctx || this.store.nodos().length === 0) {
      return;
    }
    this.dibujarNodo(ctx);
    this.store.saveSnapshot();
  }

  // Maneja el menú contextual al hacer clic derecho en el canvas
  menuContexto(event: MouseEvent) {
    event.preventDefault();

    const canvas = <HTMLCanvasElement>event.target;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Primero verifica si se hizo clic en un nodo
    const nodo = this.store.nodos().find(
      (n) => puntoEnNodoOMenos(x, y, n.x, n.y, n.radio),
    );

    if (nodo) {
      this.selectedElement = { type: 'node', data: nodo };
    } else {
      // Si no es un nodo, verifica si es una conexión
      const conexion = this.store.conexiones().find((c) => {
        const desde = this.store.nodos().find((n) => n.contador === c.desde);
        const hasta = this.store.nodos().find((n) => n.contador === c.hasta);
        if (desde && hasta) {
          return this.estaCercaDeConexion(
            x,
            y,
            desde.x,
            desde.y,
            hasta.x,
            hasta.y,
            c,
          );
        }
        return false;
      });

      if (conexion) {
        this.selectedElement = { type: 'connection', data: conexion };
      } else {
        this.selectedElement = { type: 'canvas', data: null };
      }
    }

    const menuTrigger = this.menuTrigger();
    if (menuTrigger) {
      menuTrigger.menuData = { selectedElement: this.selectedElement };
      this.menuPosition = {
        x: `${event.clientX}px`,
        y: `${event.clientY}px`,
      };
      menuTrigger.openMenu();
    }
  }
  // Permite editar el nombre de un nodo seleccionado
  editarNombre(): void {
    if (this.selectedElement?.type === 'node') {
      const nodo = this.selectedElement.data;
      const dialogRef = this.dialog.open(InputDialogComponent, {
        width: '300px',
        data: { title: 'Editar nodo', label: 'Nombre del nodo', defaultValue: nodo.nombre },
      });
      dialogRef.afterClosed().subscribe(nuevoNombre => {
        if (nuevoNombre !== undefined) {
          nodo.nombre = nuevoNombre;
          const ctx = this.canvas().nativeElement.getContext('2d');
          if (ctx) {
            this.dibujarNodo(ctx);
          }
          this.actualizarMatriz.emit();
          this.store.saveSnapshot();
        }
      });
    }
  }

  // Elimina un nodo seleccionado y sus conexiones
  eliminarNodo(): void {
    if (this.selectedElement?.type === 'node') {
      const nodo = this.selectedElement.data;
      this.store.removeNodo(nodo.contador);
      const ctx = this.canvas().nativeElement.getContext('2d');
      if (ctx) {
        this.dibujarNodo(ctx);
      }
      this.actualizarMatriz.emit();
    }
  }

  // Edita el peso de una conexión seleccionada
  editarPeso(): void {
    if (this.selectedElement?.type === 'connection') {
      const conexion = this.selectedElement.data;
      const dialogRef = this.dialog.open(InputDialogComponent, {
        width: '300px',
        data: { title: 'Editar peso', label: 'Peso de la conexión', defaultValue: conexion.peso?.toString() },
      });
      dialogRef.afterClosed().subscribe(nuevoPeso => {
        if (nuevoPeso !== undefined) {
          if (isNaN(Number(nuevoPeso))) {
            this.snackBar.open('Ingrese un numero valido', 'Cerrar', { duration: 3000 });
            return;
          }
          conexion.peso = Number(nuevoPeso);
          const ctx = this.canvas().nativeElement.getContext('2d');
          if (ctx) {
            this.dibujarNodo(ctx);
          }
        }
        this.actualizarMatriz.emit();
        this.store.saveSnapshot();
      });
    }
  }

  // Cambia la dirección de una conexión seleccionada
  toggleDirigido(): void {
    if (this.selectedElement?.type === 'connection') {
      const conexion = this.selectedElement.data;
      conexion.dirigido = !conexion.dirigido;
      const ctx = this.canvas().nativeElement.getContext('2d');
      if (ctx) {
        this.dibujarNodo(ctx);
      }
      this.actualizarMatriz.emit();
      this.store.saveSnapshot();
    }
  }

  // Elimina una conexión seleccionada
  eliminarConexion(): void {
    if (this.selectedElement?.type === 'connection') {
      const conexion = this.selectedElement.data;
      this.store.removeConexion(conexion.desde, conexion.hasta);
      const ctx = this.canvas().nativeElement.getContext('2d');
      if (ctx) {
        this.dibujarNodo(ctx);
      }
    }
  }

  // Limpia completamente el canvas y reinicia el estado del grafo
  limpiarCanvas() {
    this.store.clear();

    const ctx = this.canvas().nativeElement.getContext('2d');
    if (ctx) {
      ctx.fillStyle = this.colorFondo;
      ctx.fillRect(
        0,
        0,
        this.canvas().nativeElement.width,
        this.canvas().nativeElement.height,
      );
    }

    this.nodosActualizados.emit([]);
    this.conexionActualizada.emit([]);
    this.actualizarMatriz.emit();
  }

  undo(): void {
    this.store.undo();
    const ctx = this.canvas().nativeElement.getContext('2d');
    if (ctx) {
      this.dibujarNodo(ctx);
    }
    this.actualizarMatriz.emit();
  }

  redo(): void {
    this.store.redo();
    const ctx = this.canvas().nativeElement.getContext('2d');
    if (ctx) {
      this.dibujarNodo(ctx);
    }
    this.actualizarMatriz.emit();
  }

  render(): void {
    const ctx = this.canvas().nativeElement.getContext('2d');
    if (ctx) {
      this.dibujarNodo(ctx);
    }
  }

  // Actualiza el tamaño del canvas cuando el contenedor cambia de tamaño
  private updateCanvasSize(): void {
    const canvasContainer = this.canvasContainer();
    if (!canvasContainer) return;

    const container = canvasContainer.nativeElement;
    const rect = container.getBoundingClientRect();

    this.canvasWidth = rect.width;
    this.canvasHeight = rect.height;

    const canvas = this.canvas().nativeElement;
    canvas.width = this.canvasWidth;
    canvas.height = this.canvasHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = this.colorFondo;
      ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
      this.dibujarNodo(ctx);
    }
  }

  // Añadir método para actualizar el tamaño cuando la ventana cambia
  @HostListener('window:resize')
  onResize(): void {
    this.updateCanvasSize();
  }

  ngAfterViewInit() {
    this.updateCanvasSize();
  }
}
