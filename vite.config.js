import { defineConfig } from 'vite';

export default defineConfig({
  // Set base path for GitHub Pages deployment
  // Change 'cityscape' to your repository name
  base: process.env.NODE_ENV === 'production' ? '/cityscape/' : '/',

  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
});
