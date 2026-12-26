import { Viewer } from '@photo-sphere-viewer/core'
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin'
import '@photo-sphere-viewer/core/index.css'
import '@photo-sphere-viewer/virtual-tour-plugin/index.css'
import './style.css'
import campus from '../../content/out/campus.json'

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void }
    __CAMPUS_START_NODE__?: string
  }
}

function notifyViewerError(message: string) {
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'viewer-error', message }))
}

window.addEventListener('error', (event) => notifyViewerError(event.message || 'Viewer script error'))
window.addEventListener('unhandledrejection', (event) =>
  notifyViewerError(String(event.reason ?? 'Viewer promise error')),
)

// PUT YOUR OWN ARROWS BLOCK HERE (it replaces the next 3 lines)
const ARROWS: Record<string, { yaw: number; pitch: number }> = {
  // 'cs-1>cs-2': { yaw: 120, pitch: -15 },
}

const toRad = (deg: number) => (deg * Math.PI) / 180

// use your numbers if given, otherwise guess the direction from GPS
function arrowPosition(fromId: string, toId: string) {
  const set = ARROWS[`${fromId}>${toId}`]
  if (set) return { yaw: toRad(set.yaw), pitch: toRad(set.pitch) }
  const from = campus.nodes.find((n) => n.id === fromId)!.gps
  const to = campus.nodes.find((n) => n.id === toId)!.gps
  const east = (to[0] - from[0]) * Math.cos(toRad(from[1]))
  return { yaw: Math.atan2(east, to[1] - from[1]), pitch: toRad(-12) }
}

// turn each spot in campus.json into a tour stop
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

// flat white chevron, like Google Street View
const chevron = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 56">
  <path d="M50 6 L96 40 L84 50 L50 26 L16 50 L4 40 Z" fill="#fff" stroke="#000" stroke-opacity="0.3" stroke-width="3" stroke-linejoin="round"/>
</svg>`
const arrowImage = `data:image/svg+xml,${encodeURIComponent(chevron)}`

// open ?node=<id> if it exists, otherwise cs-1
const asked = new URLSearchParams(location.search).get('node') ?? window.__CAMPUS_START_NODE__
const startNodeId = nodes.some((n) => n.id === asked) ? asked! : 'cs-1'

function initializeViewer() {
const viewer = new Viewer({
  container: document.querySelector<HTMLDivElement>('#app')!,
  plugins: [
    VirtualTourPlugin.withConfig({
      positionMode: 'manual',
      renderMode: '2d', // each arrow stays fixed on its spot in the photo
      nodes,
      startNodeId,
      // Load only the current panorama first. Neighboring full-size images are
      // several megabytes each and eager preloading makes mobile startup slow.
      preload: false,
      transitionOptions: { showLoader: false, speed: '40rpm', effect: 'fade', rotation: true },
      arrowStyle: { image: arrowImage, size: { width: 64, height: 36 } },
    }),
  ],
})

window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'viewer-ready' }))

// show an arrow only when the user is looking towards it
const tour = viewer.getPlugin<VirtualTourPlugin>(VirtualTourPlugin)
function notifyNodeChanged(nodeId: string | undefined) {
  if (!nodeId) return
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'node-changed', nodeId }))
}

const VIEW_ANGLE = Math.PI / 4 // 45 degrees to each side

// arrows are hidden by style.css; "facing" makes one visible
function showFacedArrow() {
  const view = viewer.getPosition().yaw
  for (const link of tour.getCurrentNode()?.links ?? []) {
    const arrow = viewer.container.querySelector<HTMLElement>(`.to-${link.nodeId}`)
    if (!arrow) continue
    const diff = tour.getLinkPosition(link.nodeId).yaw - view
    const angle = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)))
    arrow.classList.toggle('facing', angle < VIEW_ANGLE)
  }
}

viewer.addEventListener('render', showFacedArrow)
tour.addEventListener('node-changed', () => {
  requestAnimationFrame(() => {
    showFacedArrow()
    notifyNodeChanged(tour.getCurrentNode()?.id)
  })
})
requestAnimationFrame(() => notifyNodeChanged(tour.getCurrentNode()?.id ?? startNodeId))

// helper: click on a road, and this prints ready lines for ARROWS
viewer.addEventListener('click', ({ data }) => {
  const deg = (rad: number) => Math.round((rad * 180) / Math.PI)
  const node = tour.getCurrentNode()
  for (const link of node?.links ?? []) {
    console.log(`'${node!.id}>${link.nodeId}': { yaw: ${deg(data.yaw)}, pitch: ${deg(data.pitch)} },`)
  }
})
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeViewer, { once: true })
} else {
  initializeViewer()
}
