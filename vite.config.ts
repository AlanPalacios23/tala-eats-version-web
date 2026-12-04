import { localApiProxy } from './dev-api-proxy';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({command, mode}) => ({
  plugins: [react(), {
    name:'tala-review-build-marker',
    transformIndexHtml(html:string){
      return process.env.VITE_PREVIEW_READONLY === 'true'
       ? html.replace('</head>','<meta name="tala-preview-mode" content="read-only" /></head>')
       : html;
    }
  }],
  server: {
    proxy: command === 'serve' && mode !== 'test'
      ? localApiProxy(process.env.TALA_EATS_DEV_API_ORIGIN)
      : undefined,
  },
}));
