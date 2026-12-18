import { defineConfig } from 'vite';

// The playground imports the package from ../src. `dedupe` resolves the package's
// dependencies from playground/node_modules, so the root package.json stays unchanged.
export default defineConfig({
  resolve: {
    dedupe: [
      '@pdfme/common',
      '@pdfme/converter',
      '@pdfme/pdf-lib',
      'buffer',
      'fast-xml-parser',
      'lucide',
      'pdfjs-dist',
    ],
  },
  server: { port: 5173 },
});
