import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /retail-portfolio/
export default defineConfig({ base: '/retail-portfolio/', plugins: [react()] });
