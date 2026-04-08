import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
  base: '/tally-days/',
  plugins: [solid()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
  },
});
