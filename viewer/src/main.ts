import { Viewer } from '@photo-sphere-viewer/core'
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin'
import '@photo-sphere-viewer/core/index.css'
import '@photo-sphere-viewer/virtual-tour-plugin/index.css'
import './style.css'
import campus from '../../content/out/campus.json'

// turn each spot in campus.json into a tour stop
const nodes = campus.nodes.map((n) => ({
  id: n.id,
  name: n.name,
  caption: n.name,
  panorama: campus.campus.imageBase + n.image,
  gps: n.gps as [number, number],
  links: n.links.map((id) => ({ nodeId: id, arrowStyle: { className: `to-${id}` } })),
  sphereCorrection: { pan: `${n.panOffset}deg` },
}))

// solid white chevron, like Google Street View
const chevron = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path d="M50 18 L94 62 L80 76 L50 46 L20 76 L6 62 Z" fill="#fff" stroke="#000" stroke-opacity="0.3" stroke-width="4" stroke-linejoin="round"/>
</svg>`
const arrowImage = `data:image/svg+xml,${encodeURIComponent(chevron)}`

// open ?node=<id> if it exists, otherwise cs-1
const asked = new URLSearchParams(location.search).get('node')
const startNodeId = nodes.some((n) => n.id === asked) ? asked! : 'cs-1'

const viewer = new Viewer({
  container: document.querySelector<HTMLDivElement>('#app')!,
  plugins: [
    VirtualTourPlugin.withConfig({
      positionMode: 'gps',
      nodes,
      startNodeId,
      preload: true, // download neighbouring photos early
      transitionOptions: { showLoader: false, speed: '40rpm', effect: 'fade', rotation: true },
      arrowStyle: { image: arrowImage, size: { width: 64, height: 64 } },
    }),
  ],
})

// show an arrow only when the user is looking towards it
const tour = viewer.getPlugin<VirtualTourPlugin>(VirtualTourPlugin)
const VIEW_ANGLE = Math.PI / 5 // 36 degrees to each side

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
tour.addEventListener('node-changed', () => requestAnimationFrame(showFacedArrow))