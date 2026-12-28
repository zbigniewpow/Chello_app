import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import legacy from '@vitejs/plugin-legacy';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Zwykłe "build" tworzy też paczkę dla starych przeglądarek.
// Tryb "podglad" pakuje całość w jeden plik HTML.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    preact(),
    mode === 'podglad' ? viteSingleFile() : mode === 'emulator' ? null : legacy({ targets: ['ios >= 11', 'chrome >= 61', 'firefox >= 60', 'edge >= 79'] }),
  ],
  build: { outDir: mode === 'production' ? 'dist' : 'dist-' + mode },
}));
