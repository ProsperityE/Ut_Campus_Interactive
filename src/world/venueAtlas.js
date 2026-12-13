import { CanvasTexture, SRGBColorSpace } from 'three'

// Each venue has a single draw for its shell, including signs, glazing and
// the field. A second atlas supplies the light emitted after sunset.
const size = 2048
const orange = '#bc500d'
const paper = '#fff9e9'

function surface() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')
}

function text(ctx, label, x, y, font, color, maxWidth) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = font
  ctx.fillText(label, x, y, maxWidth)
}

function football(ctx, width, height) {
  // Dimensions in yards, including both 10 yard end zones. The two rows
  // of hashes are 40 ft apart on the college field.
  ctx.scale(width / (160 / 3), height / 120)
  ctx.translate(80 / 3, 60)
  for (let row = -10; row < 10; row++) {
    ctx.fillStyle = row % 2 ? '#4e8342' : '#558a49'
    ctx.fillRect(-27, row * 5, 54, 5.05)
  }
  for (const side of [-1, 1]) {
    ctx.save()
    if (side < 0) ctx.rotate(Math.PI)
    ctx.fillStyle = orange
    ctx.fillRect(-27, -60, 54, 10)
    text(ctx, side < 0 ? 'LONGHORNS' : 'TEXAS', 0, -54.6, '900 8px serif', paper, 44)
    ctx.rotate(Math.PI / 2)
    for (let n = -4; n <= 4; n++) {
      text(ctx, (5 - Math.abs(n)) * 10, n * 10, 17.5, 'bold 2.6px sans-serif', paper, 3.3)
    }
    ctx.restore()
    ctx.fillStyle = paper
    ctx.fillRect(side * 26.25 - .2, -60, .4, 120)
  }
  for (let y = -50; y <= 50; y++) {
    ctx.fillStyle = paper
    if (y % 5 === 0) ctx.fillRect(-27, y - .085, 54, .17)
    else for (const x of [-24.9, -6.67, 6.67, 24.9]) ctx.fillRect(x - .34, y - .055, .68, .11)
  }
  // The game's Bevo emblem, outlined in white at midfield.
  const head = new Path2D('M5 31c10 10 21 8 32 11 4-1 8-4 13-4s9 3 13 4c11-3 22-1 32-11-4 10-14 15-30 17 2 2 8 1 12 1-5 5-11 6-15 5l-2 11-4 7-1 5H45l-1-5-4-7-2-11c-4 1-10 0-15-5 4 0 10 1 12-1C19 46 9 41 5 31Z')
  ctx.scale(.255, .255)
  ctx.translate(-50, -54)
  ctx.lineWidth = 2.4
  ctx.lineJoin = 'round'
  ctx.strokeStyle = paper
  ctx.stroke(head)
  ctx.fillStyle = orange
  ctx.fill(head)
}

function video(ctx, w, h) {
  ctx.fillStyle = '#1e2428'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = orange
  ctx.fillRect(0, 12, w, h - 106)
  for (let i = -5; i < 30; i++) {
    ctx.fillStyle = '#db732222'
    ctx.beginPath()
    ctx.moveTo(i * 60, 12)
    ctx.lineTo(i * 60 + 28, 12)
    ctx.lineTo(i * 60 - 172, h - 94)
    ctx.lineTo(i * 60 - 200, h - 94)
    ctx.fill()
  }
  text(ctx, 'TEXAS', w / 2, h * .35, 'bold 228px serif', paper, 1040)
  text(ctx, 'L O N G H O R N S', w / 2, h * .69, 'bold 55px sans-serif', paper, 900)
  text(ctx, 'HOME   21                    3RD    08:30                    GUEST   07',
    w / 2, h - 44, 'bold 38px monospace', paper, 1150)
}

function windows(ctx, glow, w, h, rows, cols, shadow) {
  const pane = w / cols
  const floor = h / rows
  ctx.fillStyle = shadow ? '#393937' : '#a8aeaa'
  ctx.fillRect(0, 0, w, h)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * pane + 2
      const y = row * floor + 3
      const gradient = ctx.createLinearGradient(0, y, 0, y + floor)
      const colors = shadow ? ['#243336', '#142125'] : ['#7896a3', '#2b4c54']
      gradient.addColorStop(0, colors[0])
      gradient.addColorStop(1, colors[1])
      ctx.fillStyle = gradient
      ctx.fillRect(x, y, pane - 4, floor - 7)
      ctx.fillStyle = col % 3 ? '#f2ebcd18' : '#05243122'
      ctx.fillRect(x, y, pane - 4, floor * .81)
      ctx.fillStyle = '#1d3138'
      ctx.fillRect(x, y + floor * .71, pane - 4, 3)
      if ((13 * col + row * 3) % 7 < 3) {
        glow.fillStyle = row % 2 ? '#ffc77a' : '#ffdd9a'
        glow.fillRect(x, y, pane - 4, floor * .71)
      }
    }
  }
}

export function createVenueAtlas() {
  const paint = surface()
  const light = surface()
  paint.fillStyle = '#fff'
  paint.fillRect(0, 0, size, size)
  light.fillStyle = '#000'
  light.fillRect(0, 0, size, size)
  const uv = {}
  function patch(name, x, y, w, h, draw, lit = false) {
    for (const ctx of [paint, light]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.clip()
    }
    draw(paint, w, h)
    if (lit) draw(light, w, h)
    paint.restore()
    light.restore()
    uv[name] = [(x + 1) / size, 1 - (y + h - 1) / size, (x + w - 1) / size, 1 - (y + 1) / size]
  }
  patch('field', 4, 4, 750, 1688, football)
  patch('video', 768, 4, 1264, 528, video, true)
  const labels = [
    ['stadium', 'DARRELL K ROYAL  •  TEXAS MEMORIAL STADIUM', '#423c36', paper],
    ['texas', 'T E X A S    L O N G H O R N S', orange, paper],
    ['library', 'LYNDON BAINES JOHNSON LIBRARY', '#ebdec6', '#483928'],
    ['bass', 'B A S S   C O N C E R T   H A L L', '#27333a', paper],
    ['gallery', 'B L A N T O N    M U S E U M    O F    A R T', '#ead7b4', '#49392d'],
    ['arena', 'M O O D Y   C E N T E R', '#292c2e', paper],
    ['austin', 'T H E   U N I V E R S I T Y   O F   T E X A S   A T   A U S T I N', orange, paper],
    ['longhorns', 'H O O K   ’ E M ,   H O R N S !', orange, paper],
  ]
  labels.forEach(([key, label, background, color], i) => {
    patch(key, 768, 548 + i * 138, 1264, 128, (ctx, w, h) => {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, w, h)
      text(ctx, label, w / 2, h * .52, 'bold 73px sans-serif', color, w * .96)
    }, color === paper)
  })
  patch('glazing', 4, 1704, 604, 332, (ctx, w, h) => windows(ctx, light, w, h, 3, 8, false))
  patch('slits', 618, 1704, 612, 212, (ctx, w, h) => windows(ctx, light, w, h, 2, 8, true))
  patch('banner', 1242, 1704, 196, 332, (ctx, w, h) => {
    ctx.fillStyle = orange
    ctx.fillRect(0, 0, w, h)
    text(ctx, 'T', w / 2, h / 2, 'bold 186px serif', paper, w - 20)
    for (const y of [18, h - 30]) ctx.fillRect(0, y, w, 12)
  })
  patch('seats', 1452, 1704, 412, 328, (ctx, w, h) => {
    // One row of metallic bleachers. The taper comes from the stepped mesh.
    ctx.scale(w / 20, h)
    ctx.fillStyle = '#777772'
    ctx.fillRect(0, 0, 20, 1)
    for (let x = 0; x < 20; x++) {
      ctx.fillStyle = ['#c5cac7', '#a6acaf', '#afb3b3', '#b8bebf'][x % 4]
      ctx.fillRect(x, .1, .96, .76)
      ctx.fillStyle = '#eaedec'
      ctx.fillRect(x, .1, .96, .09)
    }
  })
  patch('light', 1880, 1704, 152, 92, (ctx, w, h) => {
    ctx.fillStyle = '#fff1cc'
    ctx.fillRect(0, 0, w, h)
  }, true)
  uv.blank = [.97, .04, .97, .04]
  const textures = [paint, light].map(ctx => {
    const map = new CanvasTexture(ctx.canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    return map
  })
  return { uv, map: textures[0], emissiveMap: textures[1] }
}
