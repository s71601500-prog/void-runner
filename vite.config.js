import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/void-runner/' : '/',
  server: {
    allowedHosts: true
  },
  preview: {
    allowedHosts: true
  }
}));
