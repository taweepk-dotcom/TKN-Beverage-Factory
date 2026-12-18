import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

const mit = readFileSync('node_modules/three/LICENSE', 'utf8')
const notices = ['three', 'lucide', '@fontsource-variable/dm-sans', 'react', 'react-dom', 'scheduler', 'zustand',
  'react-use-measure', 'use-sync-external-store', 'suspend-react', 'its-fine']
  .map(name => name + '\n' + readFileSync(`node_modules/${name}/LICENSE`, 'utf8'))
  .join('\n\n') + '\n\n@react-three/fiber (MIT) — Paul Henschel and contributors\n' +
  mit.slice(mit.indexOf('Permission is hereby granted'))

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'bundle-notices',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: html => html + '\n<!--\n' + notices + '\n-->'
      }
    }
  ],
  build: { target: 'es2022' }
})
