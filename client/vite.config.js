
import { defineConfig } from 'vite';
import {readFileSync} from 'node:fs';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const packages=JSON.parse(readFileSync(new URL('./package-lock.json',import.meta.url),'utf8')).packages;
const licenses=Object.keys(packages[''].dependencies).map(name=>{
  const entry=packages['node_modules/'+name];
  return [name,entry.version,entry.license];
});
const revision=process.env.RENDER_GIT_COMMIT||process.env.UIR_BUILD_ID||'';
export default defineConfig({
  define:{
    __PAGE_ENV__:JSON.stringify(process.env.REVIEW_BUILD==='1'?'review':'standard'),
    __APP_BUILD__:JSON.stringify(/^[a-f0-9]{7,64}$/i.test(revision)?revision:'Local build'),
    __APP_LICENSES__:JSON.stringify(licenses)
  },
  plugins: [
    react(),

    VitePWA({
      disable: process.env.REVIEW_BUILD === '1',
      registerType: 'autoUpdate',

      includeAssets: ['favicon.ico'],

      manifest: {
        name: 'Committee Management',
        short_name: 'Committee',
        description: 'Committee Member and Payment Management App',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',

        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],

  server: {
    port: 5173
  }
});
