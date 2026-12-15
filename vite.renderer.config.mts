import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

// https://vitejs.dev/config
export default defineConfig({
  define: {
    // Used as %APP_VERSION% in index.html
    'import.meta.env.APP_VERSION': JSON.stringify(pkg.version)
  }
});
