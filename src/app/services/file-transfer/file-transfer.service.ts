import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class FileTransferService {
  async exportJson(data: unknown, fileName: string): Promise<boolean> {
    const name = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });

    this.downloadBlob(blob, name);
    return true;
  }

  async importJson<T = unknown>(acceptedExtensions: string[] = ['.json']): Promise<T> {
    const file = await this.pickFile(acceptedExtensions);
    const text = await file.text();

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error('El archivo no contiene JSON válido');
    }
  }

  async exportPng(canvas: HTMLCanvasElement, fileName: string): Promise<boolean> {
    const name = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }

  private downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  private pickFile(extensions: string[]): Promise<File> {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = extensions.join(',');

      input.onchange = () => {
        const file = input.files?.[0];
        if (file) {
          resolve(file);
        } else {
          reject(new Error('No se seleccionó ningún archivo'));
        }
      };

      input.click();
    });
  }
}
