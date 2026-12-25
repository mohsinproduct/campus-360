import { Viewer } from '@photo-sphere-viewer/core'
import '@photo-sphere-viewer/core/index.css'
import './style.css'
import campus from '../../content/out/campus.json'

const node = campus.nodes.find((n) => n.id === 'cs-1')!

new Viewer({
  container: document.querySelector<HTMLDivElement>('#app')!,
  panorama: campus.campus.imageBase + node.image,
  caption: node.name,
})