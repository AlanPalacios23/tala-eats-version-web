import { localApiProxy } from './dev-api-proxy';
import {resolve} from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

/** Separate entry, executable JS, service worker and origin for the driver role.
 * No customer App.tsx, checkout or RestaurantWorkspace is imported.
 */
export default defineConfig(({command, mode}) => ({
 plugins:[react(),{
  name:'tala-driver-standalone-preview-fallback',
  configurePreviewServer(server){
   // Unlike Nginx 18199, Vite multi-page preview does not rewrite the
   // /repartidor client routes to its custom HTML by default.
   server.middlewares.use((req,_res,next)=>{
    const route=(req.url??'').split('?')[0];
    if(route==='/repartidor'||route.startsWith('/repartidor/')){
     req.url='/repartidores.html';
    }
    next();
   });
  }
 },{
  name:'tala-driver-review-marker',
  transformIndexHtml(html:string){
   return process.env.VITE_PREVIEW_READONLY==='true'
    ?html.replace('</head>','<meta name="tala-preview-mode" content="read-only"/></head>')
    :html;
  }
 }],
 build:{outDir:'dist-repartidores',emptyOutDir:true,
  rollupOptions:{input:resolve(process.cwd(),'repartidores.html')}},
 server: {
    proxy: command === 'serve' && mode !== 'test'
      ? localApiProxy(process.env.TALA_EATS_DEV_API_ORIGIN)
      : undefined,
  },
}));
