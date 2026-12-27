import { Cache, Viewer } from '@photo-sphere-viewer/core'
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin'
import '@photo-sphere-viewer/core/index.css'
import '@photo-sphere-viewer/virtual-tour-plugin/index.css'
import './style.css'
import campus from '../../content/out/campus.json'

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void }
    __CAMPUS_START_NODE__?: string
    campusTour: { retry(): void; north(): void; facePath(): void }
  }
}

function send(type: string, data = {}) {
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type, ...data }))
}

let failedId: string | undefined
window.addEventListener('error', (event) => send('viewer-error', { message: event.message }))
window.addEventListener('unhandledrejection', (event) => {
  // The plugin rethrows failed loads after the more specific panorama-error event.
  if (!failedId) send('viewer-error', { message: String(event.reason) })
})

const ARROWS: Record<string, { yaw: number; pitch: number }> = {}
const toRad = (deg: number) => (deg * Math.PI) / 180
const byId = new Map(campus.nodes.map((node) => [node.id, node]))

function arrowPosition(fromId: string, toId: string) {
  const set = ARROWS[`${fromId}>${toId}`]
  if (set) return { yaw: toRad(set.yaw), pitch: toRad(set.pitch) }
  const from = byId.get(fromId)!.gps
  const to = byId.get(toId)!.gps
  const east = (to[0] - from[0]) * Math.cos(toRad(from[1]))
  return { yaw: Math.atan2(east, to[1] - from[1]), pitch: toRad(-12) }
}

const nodes = campus.nodes.map((n) => ({
  id: n.id,
  name: n.name,
  caption: n.name,
  panorama: campus.campus.imageBase + n.image,
  links: n.links.map((id) => ({
    nodeId: id,
    position: arrowPosition(n.id, id),
    arrowStyle: { className: `to-${id}` },
  })),
  sphereCorrection: { pan: `${n.panOffset}deg` },
}))

const chevron = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 52">
  <ellipse cx="36" cy="27" rx="33" ry="22" fill="#092D36" fill-opacity=".83" stroke="white" stroke-width="2"/>
  <path d="M18 31 36 18 54 31" fill="none" stroke="#5FE8C1" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`
const arrowImage = `data:image/svg+xml,${encodeURIComponent(chevron)}`
const asked = new URLSearchParams(location.search).get('node') ?? window.__CAMPUS_START_NODE__
const startNodeId = asked && byId.has(asked) ? asked : nodes[0].id

function initializeViewer() {
  const container = document.querySelector<HTMLDivElement>('#app')!
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  Cache.maxItems = 4
  Cache.ttl = 180
  const arrows = new Map<string, HTMLImageElement>()

  const viewer = new Viewer({
    container,
    navbar: window.ReactNativeWebView ? false : ['caption'],
    moveSpeed: 2,
    plugins: [
      VirtualTourPlugin.withConfig({
        positionMode: 'manual',
        renderMode: '2d',
        nodes,
        startNodeId,
        // Warm compressed files only, not a full decoded texture for every link.
        preload: false,
        transitionOptions: {
          showLoader: false, speed: reducedMotion ? 1 : 420, effect: 'fade', rotation: !reducedMotion,
        },
        arrowStyle: {
          size: { width: 68, height: 50 },
          // Capture even off-camera links: PSV attaches their DOM nodes lazily.
          element({ nodeId }) {
            const arrow = new Image()
            arrow.src = arrowImage
            arrow.alt = `Walk to ${byId.get(nodeId)?.name}`
            arrows.set(nodeId, arrow)
            return arrow
          },
        },
      }),
    ],
  })
  const tour = viewer.getPlugin<VirtualTourPlugin>(VirtualTourPlugin)
  let generation = 0
  let pathIndex = 0
  let moving = true
  let lastHeading = -1

  // PSV's equirectangular adapter uses the URL as both file and cache key.
  // Three's FileLoader shares in-flight requests with a foreground navigation.
  async function warmNeighbors(id: string, version: number) {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
    }).connection
    if (connection?.saveData || connection?.effectiveType?.includes('2g')) return

    for (const neighbor of byId.get(id)!.links.slice(0, 2)) {
      if (version !== generation || document.hidden) return
      const url = campus.campus.imageBase + byId.get(neighbor)!.image
      try {
        await viewer.textureLoader.loadFile(url, undefined, url)
        Cache.purge()
      } catch {
        // Speculative requests must never interrupt the user's current view.
      }
    }
  }

  function updateArrows() {
    const view = viewer.getPosition().yaw
    for (const [id, element] of arrows) {
      const diff = tour.getLinkPosition(id).yaw - view
      const angle = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)))
      element.classList.toggle('facing', angle < Math.PI / 4)
    }
  }

  function reportHeading() {
    // World yaw already incorporates sphereCorrection. North is zero, east is 90°.
    const degrees = Math.round(viewer.getPosition().yaw * 180 / Math.PI + 360) % 360
    if (degrees !== lastHeading) {
      lastHeading = degrees
      send('heading', { degrees })
    }
  }
  let pendingHeading: number | undefined
  viewer.addEventListener('position-updated', () => {
    updateArrows()
    if (pendingHeading === undefined && window.ReactNativeWebView) {
      pendingHeading = window.setTimeout(() => {
        pendingHeading = undefined
        reportHeading()
      }, 65)
    }
  })

  viewer.addEventListener('panorama-load', () => {
    generation++
    moving = true
    arrows.clear()
    if (tour.getCurrentNode()) container.classList.add('moving')
  })
  viewer.addEventListener('panorama-error', ({ panorama }) => {
    container.classList.remove('moving')
    failedId = nodes.find((n) => n.panorama === panorama)?.id
    Cache.remove(panorama, panorama)
    send(failedId ? 'panorama-error' : 'viewer-error')
  })

  tour.addEventListener('node-changed', ({ node }) => {
    const version = generation
    failedId = undefined
    moving = false
    pathIndex = 0
    Cache.purge()
    container.classList.remove('moving')
    requestAnimationFrame(() => {
      if (version !== generation) return
      updateArrows()
      reportHeading()
      send('node-changed', { nodeId: node.id })
      window.setTimeout(() => void warmNeighbors(node.id, version), 350)
    })
  })

  window.campusTour = {
    retry() {
      if (!failedId) return
      const id = failedId
      const link = tour.getCurrentNode()?.links?.find((item) => item.nodeId === id)
      void tour.setCurrentNode(id, undefined, link).catch(() => send('panorama-error'))
    },
    north() {
      if (moving) return
      if (reducedMotion) viewer.rotate({ yaw: 0, pitch: 0 })
      else void viewer.animate({ yaw: 0, pitch: 0, speed: 400 })
    },
    facePath() {
      const links = tour.getCurrentNode()?.links
      if (moving || !links?.length) return
      void tour.gotoLink(links[pathIndex++ % links.length].nodeId, reducedMotion ? 0 : 450)
    },
  }
  send('viewer-ready')

  // Keep manual arrow calibration in the standalone development viewer.
  if (import.meta.env.DEV) {
    viewer.addEventListener('click', ({ data }) => {
      const deg = (rad: number) => Math.round((rad * 180) / Math.PI)
      const node = tour.getCurrentNode()
      for (const link of node?.links ?? []) {
        console.log(`'${node!.id}>${link.nodeId}': { yaw: ${deg(data.yaw)}, pitch: ${deg(data.pitch)} },`)
      }
    })
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeViewer, { once: true })
} else {
  initializeViewer()
}
