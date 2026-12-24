import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: { host: '0.0.0.0', port: 5184, strictPort: true, allowedHosts: true, fs: { allow: ['/home/user/Nobab2393'] } },
});
