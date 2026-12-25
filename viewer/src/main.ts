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
  links: n.links.map((id) => ({ nodeId: id })),
  sphereCorrection: { pan: `${n.panOffset}deg` },
}))

// open ?node=<id> if it exists, otherwise cs-1
const asked = new URLSearchParams(location.search).get('node')
const startNodeId = nodes.some((n) => n.id === asked) ? asked! : 'cs-1'

new Viewer({
  container: document.querySelector<HTMLDivElement>('#app')!,
  plugins: [
    VirtualTourPlugin.withConfig({
      positionMode: 'gps',
      nodes,
      startNodeId,
    }),
  ],
})