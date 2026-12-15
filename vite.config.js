import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // <-- Ye hona chahiye

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // <-- Ye hona chahiye
  ],
})