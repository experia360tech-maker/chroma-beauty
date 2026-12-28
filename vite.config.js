import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({mode}) => {
  const env=loadEnv(mode,process.cwd(),'');
  return {
    plugins: [react()],
    base: process.env.VERCEL ? '/' : '/chroma-beauty/',
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'https://chroma-beauty-api.onrender.com',
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
