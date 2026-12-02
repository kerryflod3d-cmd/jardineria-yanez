import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL || 'https://jardineria-yanez.vercel.app',
  vite: { plugins: [tailwindcss()] },
});
