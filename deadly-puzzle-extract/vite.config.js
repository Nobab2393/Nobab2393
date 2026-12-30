import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({resolve:{alias:{'@':path.resolve('src')}},server:{host:'0.0.0.0',allowedHosts:true}});
