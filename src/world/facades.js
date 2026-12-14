import * as THREE from 'three'

const size = 256

function rectangle(ctx, fill, x, y, width, height) {
  ctx.fillStyle = fill
  ctx.fillRect(x, y, width, height)
}

function opening(ctx, x, y, width, height, arched) {
  ctx.beginPath()
  if (arched) {
    const radius = Math.min(width / 2, height * 0.6)
    ctx.moveTo(x, y + height)
    ctx.lineTo(x, y + radius)
    ctx.ellipse(x + width / 2, y + radius, width / 2, radius, 0, Math.PI, Math.PI * 2)
    ctx.lineTo(x + width, y + height)
    ctx.closePath()
  } else {
    ctx.rect(x, y, width, height)
  }
}

function wallCourses(ctx, spec, random) {
  const { wall, material } = spec
  rectangle(ctx, wall, 0, 0, size, size)
  const [columns, rows] = {
    brick: [16, 40], limestone: [5, 12], ribbed: [50, 1], siding: [1, 24],
    panel: [4, 3], metal: [28, 1], glass: [6, 1], concrete: [2, 2]
  }[material] || [1, 1]
  for (let row = 0; row < rows; row++) {
    const w = size / columns
    const h = size / rows
    const shift = columns > 1 && rows > 3 && row % 2 ? w / 2 : 0
    for (let i = -1; i < columns; i++) {
      const x = i * w + shift
      const y = row * h
      rectangle(ctx, random() > 0.5 ? '#fffdf41c' : '#4018000c', x, y, w, h)
      if (rows > 1) {
        rectangle(ctx, '#54281032', x, y, w, 1)
        rectangle(ctx, '#fff6cc88', x, y + 1, w, 1)
      }
      if (columns > 1) {
        rectangle(ctx, '#492b1729', x, y, 1, h)
        if (rows === 1) rectangle(ctx, '#fff8ed66', x + 1, y, 1, h)
      }
    }
  }
}

function glazedWindow(ctx, spec, x, y, width, height, arch, ground) {
  const stone = spec.cornice === 'carved'
  const thickness = stone ? 7 : 3
  const frame = stone ? '#45382d' : '#25373d'
  opening(ctx, x, y, width, height, arch)
  ctx.save()
  ctx.shadowColor = '#4c230ba8'
  ctx.shadowOffsetY = 6
  ctx.shadowBlur = 5
  ctx.fillStyle = spec.trim
  ctx.lineWidth = thickness * 2
  ctx.strokeStyle = spec.trim
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.clip()
  const sky = ctx.createLinearGradient(0, y, 0, y + height)
  sky.addColorStop(0, '#28404e')
  sky.addColorStop(0.13, '#82acba')
  sky.addColorStop(0.5, spec.glass)
  sky.addColorStop(0.86, '#30434b')
  sky.addColorStop(1, '#263640')
  rectangle(ctx, sky, x, y, width, height)
  rectangle(ctx, '#06131c55', x, y, width * 0.26, height)
  rectangle(ctx, '#06131c77', x, y, 5, height)
  rectangle(ctx, '#15202c88', x, y, width, 9)
  if (spec.feature === 'etched-glass') {
    // Suggest the archive's etched manuscript pages at street level.
    ctx.lineWidth = 1.4
    ctx.strokeStyle = '#e2efec95'
    ctx.beginPath()
    for (let line = 0; line < 9; line++) {
      const py = y + 22 + line*20
      ctx.moveTo(x-4, py)
      for (let i = 0; i < 13; i++) {
        const px = x-4 + i*6
        const loop = 12 + 6*Math.sin(i*9 + line)
        ctx.bezierCurveTo(px+8,py-5,px-3,py-loop,px+3,py)
        ctx.quadraticCurveTo(px+5,py+4,px+6,py)
      }
    }
    ctx.stroke()
  }
  if (arch) {
    const r = width / 2
    const centerY = y + Math.min(r, height * 0.6)
    ctx.beginPath()
    for (let i = 1; i <= 5; i++) {
      ctx.moveTo(x + r, centerY)
      ctx.lineTo(x + r + r * Math.cos(i * Math.PI / 6), centerY - r * Math.sin(i * Math.PI / 6))
    }
    ctx.strokeStyle = frame
    ctx.lineWidth = 2
    ctx.stroke()
    rectangle(ctx, frame, x, centerY - 2, width, 4)
  }
  if (stone || width > 79) {
    rectangle(ctx, frame, x + width / 2 - 1.5, y, 3, height)
    rectangle(ctx, '#f0e8c760', x + width / 2 + 1, y, 1, height)
  }
  const transoms = stone ? 3 : 1
  for (let k = 1; k <= transoms; k++) {
    const level = y + (arch ? width * 0.45 : 0) + (height - (arch ? width * 0.45 : 0)) * k / (transoms + 1)
    rectangle(ctx, frame, x, level, width, 3)
    rectangle(ctx, '#f8ddbc77', x, level + 3, width, 1)
  }
  opening(ctx, x, y, width, height, arch)
  ctx.strokeStyle = frame
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.restore()
  if (stone) {
    rectangle(ctx, '#65462a55', x - 10, y + height + 5, width + 20, 10)
    rectangle(ctx, spec.trim, x - 9, y + height, width + 18, 6)
    if (arch) {
      rectangle(ctx, '#9c713b66', x + width / 2 - 7, y - 13, 14, 13)
      rectangle(ctx, spec.trim, x + width / 2 - 6, y - 15, 12, 13)
    }
    if (!ground && spec.feature === 'union-balconies') {
      for (let i = x; i <= x + width; i += 8) rectangle(ctx, '#38291c', i, y + height - 34, 2, 34)
      rectangle(ctx, '#37241b', x - 2, y + height - 35, width + 4, 4)
    }
  }
}

export function windowLayout(spec, ground) {
  const stone = spec.cornice === 'carved'
  const arch = spec.arches === 'all' || spec.arches === (ground ? 'ground' : 'upper')
  const lobby = ground && ['glass', 'awning', 'canopy'].includes(spec.entrance)
  const broad = ['panel', 'glass'].includes(spec.material)
  const library = spec.feature === 'concrete-ribbons'
  const openingRatio = lobby ? 0.94 : spec.opening
  const height = lobby ? 204 : library ? 89 : broad ? 192 : stone ? 150 : 135
  const y = lobby ? 34 : library ? 60 : broad ? 19 : 43
  const gap = stone ? 15 : broad || lobby ? 2 : 6
  const width = (size * openingRatio - gap * (spec.columns - 1)) / spec.columns
  return {stone,arch,openingRatio,height,y,gap,width}
}

function bay(ctx, spec, ground, random) {
  wallCourses(ctx, spec, random)
  const {stone,arch,openingRatio,height,y,gap,width} = windowLayout(spec,ground)
  if (spec.material === 'parking') {
    rectangle(ctx, '#23252a', 13, 16, 230, 153)
    rectangle(ctx, '#4d4f50', 13, 102, 230, 67)
    rectangle(ctx, '#7c7767', 13, 156, 230, 13)
    rectangle(ctx, '#d7d2c1', 13, 107, 230, 6)
  } else if (openingRatio > 0) {
    for (let i = 0; i < spec.columns; i++) {
      const x = (size - size * openingRatio) / 2 + i * (width + gap)
      glazedWindow(ctx, spec, x, y, width, height, arch, ground)
    }
  }
  rectangle(ctx, '#29130535', 0, 0, size, 6)
  rectangle(ctx, spec.trim, 0, size - 9, size, 7)
  if (stone || ground) {
    rectangle(ctx, '#50280030', 0, size - 15, size, 5)
    rectangle(ctx, '#fff4d9ab', 0, size - 10, size, 2)
  }
  if (ground) {
    const gradient = ctx.createLinearGradient(0, size - 35, 0, size)
    gradient.addColorStop(0, '#3e250600')
    gradient.addColorStop(1, '#3825128a')
    rectangle(ctx, gradient, 0, size - 35, size, 35)
  }
}

function terracotta(ctx, random) {
  for (let i = 0; i < 16; i++) {
    const x = i * 16
    const roll = ctx.createLinearGradient(x, 0, x + 16, 0)
    roll.addColorStop(0, '#9c7263')
    roll.addColorStop(0.32, '#fff9f8')
    roll.addColorStop(1, '#b68a76')
    rectangle(ctx, roll, x, 0, 16, size)
    for (let j = 0; j < size; j += 32) {
      rectangle(ctx, random() > 0.5 ? '#ffa98333' : '#96372335', x, j, 16, 32)
      rectangle(ctx, '#673a2866', x, j, 16, 2)
    }
  }
}

// A texture array keeps adjacent facades isolated at every mip level.
// The fourth channel stores coverage of panes that can light up at dusk.
export function createFacades(styles) {
  const layers = 2 + styles.length * 2
  const bytes = size * size * 4
  const pixels = new Uint8Array(bytes * layers)
  pixels.fill(255, 0, bytes)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let seed = 169
  const random = () => (seed = 48271 * seed % 2147483647) / 2147483647
  const lookup = new Map()
  for (let layer = 1; layer < layers; layer++) {
    if (layer === 1) terracotta(ctx, random)
    else {
      const spec = styles[Math.floor((layer - 2) / 2)]
      if (layer % 2 === 0) lookup.set(spec, layer)
      bay(ctx, spec, layer % 2 === 0, random)
    }
    const rgba = ctx.getImageData(0, 0, size, size).data
    for (let j = 0; j < size; j++) {
      const src = (size - 1 - j) * size * 4
      const dst = layer * bytes + j * size * 4
      for (let i = 0; i < size * 4; i += 4) {
        const grain = (random() - 0.5) * 11
        pixels[dst+i] = Math.min(255, rgba[src+i] + grain)
        pixels[dst+i+1] = Math.min(255, rgba[src+i+1] + grain)
        pixels[dst+i+2] = Math.min(255, rgba[src+i+2] + grain)
        pixels[dst+i+3] = rgba[src+i+2] > rgba[src+i] + 14 ? 255 : 0
      }
    }
  }
  const tiles = new THREE.DataArrayTexture(pixels, size, size, layers)
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
  tiles.magFilter = THREE.LinearFilter
  tiles.minFilter = THREE.LinearMipmapLinearFilter
  tiles.anisotropy = 4
  tiles.generateMipmaps = true
  tiles.colorSpace = THREE.SRGBColorSpace
  tiles.needsUpdate = true

  // Per-layer material response. Repeated indices keep ground and upper
  // storeys on the same finish while sharing one draw call.
  const finishes = new Uint8Array(layers*4)
  styles.forEach((style,i)=>{
    const polish=({metal:180,glass:234,panel:110,concrete:16,brick:8})[style.material] ?? 28
    for(const j of [2,3]) finishes.set([polish,style.material==='glass'?220:135,0,255],(i*2+j)*4)
  })
  const response = new THREE.DataTexture(finishes,layers,1)
  response.needsUpdate=true
  const night = { value: 0 }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  material.onBeforeCompile = shader => {
    shader.uniforms.facades = { value: tiles }
    shader.uniforms.night = night
    shader.uniforms.response = {value:response}
    shader.vertexShader = `
      attribute vec2 tile;
      varying vec2 vUV;
      flat varying vec2 vTile;
    ` + shader.vertexShader.replace('#include <uv_vertex>', 'vUV = uv; vTile = tile;')
    shader.fragmentShader = `
      uniform highp sampler2DArray facades;
      uniform float night;
      uniform sampler2D response;
      varying vec2 vUV;
      flat varying vec2 vTile;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      // The bay seed and material index are constants per face. Even tiny
      // perspective interpolation errors scramble the blinds and room lights.
      vec4 vBay = vec4(vUV, vTile);
      // Modelled glazing and signed stone panels share the plain atlas layer.
      if(vTile.x == 0.){
        float blue = diffuseColor.b-diffuseColor.r;
        if(blue>.04){
          vec3 reflection = inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
          float up = smoothstep(-.08,.45,reflection.y);
          totalEmissiveRadiance += (1.-night)*mix(vec3(.011,.013,.018),vec3(.07,.14,.21),up);
          totalEmissiveRadiance += night*smoothstep(.22,.38,blue)*vec3(1.15,.88,.49);
        }
      }
      vec4 paint = texture(facades, vBay.xyz);
      diffuseColor.rgb *= paint.rgb;
      if (vBay.z == 1.) {
        // Cylindrical rolls with soft self-shading, filtered at distance.
        float u=vBay.x*16.;
        float roll=cos(6.283185*u);
        float level=1.-smoothstep(.12,.6,fwidth(u));
        diffuseColor.rgb*=1.+level*(.26*roll-.13*sin(6.283185*u));
      }
      if (vBay.z > 1.5) {
        vec3 seed = fract(vec3(floor(vBay.xy), vBay.w) * vec3(0.1031, 0.1030, 0.0973));
        seed += dot(seed, seed.yzx + 33.33);
        float lamp = fract((seed.x + seed.y) * seed.z);
        vec2 finish=texelFetch(response,ivec2(int(vBay.z),0),0).rg;
        vec3 eye=normalize(vViewPosition);
        vec3 norm=normalize(vNormal);
        vec3 reflected=inverseTransformDirection(reflect(-eye,norm),viewMatrix);
        float sky=smoothstep(-.09,.36,reflected.y+.04*sin(13.*reflected.x));
        float fresnel=pow(1.-abs(dot(eye,norm)),3.);
        float coating=finish.x*(1.-paint.a);
        vec3 tint=mix(vec3(.055,.084,.057),vec3(.25,.47,.68),sky);
        float shade=fract(47.*lamp);
        float blinds=step(.62,shade)*step(1.-.5*lamp,fract(vBay.y))*paint.a;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.32,.24),blinds*.67);
        diffuseColor.rgb*=1.-.53*lamp*paint.a;
        float edge=min(fract(vBay.y),1.-fract(vBay.y));
        diffuseColor.rgb*=.8+.2*smoothstep(.0,.09,edge);
        totalEmissiveRadiance+=tint*(1.-night)*(
          paint.a*(.15+finish.y*.27+fresnel*.58)*(1.-blinds*.6)+coating*(.06+.28*fresnel));
        float light=night*paint.a*smoothstep(.61,.74,lamp);
        totalEmissiveRadiance+=mix(vec3(1.,.51,.17),vec3(1.,.84,.57),shade)*light*(.2+.47*lamp);
      }
    `)
  }
  return { material, lookup, night }
}
