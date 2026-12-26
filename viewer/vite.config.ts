import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'

function inlineViewerAssets() {
  return {
    name: 'inline-viewer-assets',
    writeBundle(options) {
      const outputDir = path.resolve(options.dir ?? 'dist')
      const htmlPath = path.join(outputDir, 'index.html')
      let html = fs.readFileSync(htmlPath, 'utf8')

      html = html.replace(/<script[^>]+src="([^"]+)"[^>]*><\/script>/, (_, src) => {
        const scriptPath = path.resolve(outputDir, src)
        return `<script>${fs.readFileSync(scriptPath, 'utf8')}</script>`
      })

      html = html.replace(/<link[^>]+href="([^"]+\.css)"[^>]*>/, (_, href) => {
        const cssPath = path.resolve(outputDir, href)
        return `<style>${fs.readFileSync(cssPath, 'utf8')}</style>`
      })

      fs.rmSync(path.join(outputDir, 'assets'), { recursive: true, force: true })
      fs.writeFileSync(htmlPath, html)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [inlineViewerAssets()],
  build: {
    outDir: '../app/assets/viewer',
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
})
