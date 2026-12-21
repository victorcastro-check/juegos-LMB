import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Modo artefacto: un único index.html autocontenido. Para la app independiente (PWA) basta con quitar viteSingleFile.
export default defineConfig({ plugins: [react(), viteSingleFile()], build: { minify: true, target: 'es2020' } });
