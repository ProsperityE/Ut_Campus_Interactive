import { roadWidth } from '../core/geo.js'

function trace(ctx, points) {
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
}

function areaColor(tags) {
  if (tags.natural === 'water' || tags.leisure === 'swimming_pool') return '#87c7cf'
  if (tags.amenity === 'parking') return '#d9d0be'
  if (tags.leisure === 'pitch') return '#95b77f'
  if (tags.landuse === 'grass' || tags.leisure === 'park' || tags.leisure === 'garden') return '#adc88a'
  if (tags.natural === 'wood' || tags.natural === 'scrub') return '#91b585'
  if (tags.highway === 'pedestrian') return '#fff4df'
}

// Bake one north-up basemap. HUD and full map sample it at independent zooms.
export function cartography(data) {
  const {left, top, right, bottom} = data.limits
  const atlas = document.createElement('canvas')
  const ratio = (data.era?.id==='today'?4096:2304) / Math.max(right-left,bottom-top)
  atlas.width = Math.ceil((right-left)*ratio)
  atlas.height = Math.ceil((bottom-top)*ratio)
  const c = atlas.getContext('2d', {alpha: false})
  c.scale(ratio, ratio)
  c.translate(-left,-top)
  c.fillStyle = data.era?.id==='1883'?'#c7cf98':'#e9e2cd'
  c.fillRect(left,top,right-left,bottom-top)
  for (const {rings,tags} of data.areas) {
    const fill = areaColor(tags)
    if (!fill) continue
    c.beginPath()
    for (const ring of rings) trace(c,ring)
    c.fillStyle = fill
    c.fill('evenodd')
  }
  c.lineJoin = c.lineCap = 'round'
  const streets = [], walks = []
  for (const line of data.lines) {
    if (line.tags.waterway) {
      c.strokeStyle = '#93cdd4'
      c.lineWidth = 6
      c.beginPath()
      trace(c,line.points)
      c.stroke()
    }
    if (!line.tags.highway) continue
    const walking = ['steps','path','footway','cycleway','pedestrian'].includes(line.tags.highway)
    if (walking) walks.push(line)
    else streets.push(line)
  }
  function strokes(group, color, extra) {
    c.strokeStyle = color
    for (const {points, tags} of group) {
      c.lineWidth = roadWidth(tags) + extra
      c.beginPath()
      trace(c,points)
      c.stroke()
    }
  }
  strokes(streets,'#c9bfab',2.3)
  strokes(streets,'#fffdf5',0.4)
  strokes(walks,data.era?.id==='1883'?'#c8945a':'#fff9e9',0.65)
  for (const [x,z] of data.trees) {
    c.beginPath()
    c.arc(x,z,2.7,0,2*Math.PI)
    c.fillStyle = '#87ab73a6'
    c.fill()
  }
  c.lineWidth = 0.95
  for (const b of data.buildings) {
    c.beginPath()
    for (const ring of b.rings) {
      trace(c,ring)
      c.closePath()
    }
    const core = b.ref || b.tags.building === 'university'
    c.fillStyle = b.construction ? '#ce9c42' : b.landmark ? '#d38553' : core ? '#dca880' : '#ccbca7'
    c.strokeStyle = core ? '#a46d49' : '#b09f8d'
    c.fill('evenodd')
    c.stroke()
  }

  return function paint(ctx, w, h, x, z, zoom) {
    ctx.fillStyle = '#e9e2cd'
    ctx.fillRect(0,0,w,h)
    ctx.drawImage(atlas, w/2+(left-x)*zoom,h/2+(top-z)*zoom,atlas.width*zoom/ratio,atlas.height*zoom/ratio)
  }
}

export function marker(ctx, x, y, angle) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.lineJoin = 'round'
  ctx.shadowBlur = 5
  ctx.shadowColor = '#38240dbb'
  ctx.beginPath()
  ctx.moveTo(0,-13)
  ctx.lineTo(9.5,10)
  ctx.lineTo(0,6)
  ctx.lineTo(-9.5,10)
  ctx.closePath()
  ctx.lineWidth = 4
  ctx.strokeStyle = 'white'
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#dc590e'
  ctx.fill()
  ctx.restore()
}

export function pin(ctx,x,y) {
  ctx.save()
  ctx.translate(x,y)
  ctx.fillStyle = '#c64b0c'
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.bezierCurveTo(-3,-3,-10,-10,-10,-16)
  ctx.arc(0,-16,10,Math.PI,Math.PI*2)
  ctx.bezierCurveTo(10,-10,3,-3,0,0)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(0,-16,3.5,0,2*Math.PI)
  ctx.fill()
  ctx.restore()
}
