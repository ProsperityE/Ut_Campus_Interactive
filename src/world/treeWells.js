import * as THREE from 'three'
import { quality } from '../core/quality.js'
import { heightAt } from './elevation.js'

// A shared mulch surface. On pavement, cast-iron slots cover the outer
// third of the bed, leaving an open soil pocket around the trunk.
function surface(grate) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.translate(128,128)
  ctx.fillStyle = '#66412b'
  ctx.fillRect(-128,-128,256,256)
  for (let i=0; i<4500; i++) {
    ctx.fillStyle = ['#2f211c88','#ce955555','#452d1eaa'][i%3]
    ctx.fillRect(128*Math.sin(i*3.9),128*Math.cos(i*2.77),2+i%6,1+i%2)
  }
  if (grate) {
    const ring = (radius,width,color) => {
      ctx.beginPath()
      ctx.arc(0,0,radius,0,Math.PI*2)
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    }
    ring(104,50,'#343a39')
    for (let i=0; i<72; i++) {
      ctx.rotate(Math.PI/36)
      ctx.fillStyle = '#161919'
      ctx.fillRect(84,-2,37,5)
      ctx.fillStyle = '#878982'
      ctx.fillRect(84,-3,37,1)
      if (i%9===0) {
        ctx.fillStyle = '#bdb59d'
        ctx.fillRect(100,-2,4,4)
      }
    }
    for (const r of [81,102,124]) ring(r,2,'#81857c')
  }
  // White sample for the vertex-tinted stone faces.
  ctx.fillStyle = '#fff'
  ctx.fillRect(-128,-128,20,20)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function edging(well) {
  const n = well ? 24 : 12
  const y = well ? .17 : .115
  const positions = [], colors = [], uv = [], indices = []
  const color = new THREE.Color()
  function vertex(i,r,h,tint,soil) {
    const a = 2*Math.PI*i/n
    const x = Math.cos(a), z = Math.sin(a)
    positions.push(r*x,h,r*z)
    colors.push(...color.setHex(tint).toArray())
    if (soil) uv.push(.5+.49*x,.5+.49*z)
    else uv.push(.04,.96)
  }
  positions.push(0,.073,0)
  colors.push(1,1,1)
  uv.push(.5,.5)
  for (let i=0; i<n; i++) {
    vertex(i,.85,.073,0xffffff,true)
    indices.push(0,(i+1)%n+1,i+1)
  }
  // A separate inner return and bevel give the coping real depth. The
  // buried outer edge closes small gaps on curving or irregular terrain.
  function strip(a,b,tint) {
    for (let i=0; i<n; i++) {
      const k = positions.length/3
      const t = i%3===0 ? tint : tint+0x040302
      vertex(i,...a,t)
      vertex(i+1,...a,t)
      vertex(i+1,...b,t)
      vertex(i,...b,t)
      indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  strip([.85,.073],[.85,y],0x987c60)
  strip([.85,y],[.98,y],0xe3c499)
  strip([.98,y],[1,y-.022],0xf7dfb5)
  strip([1,y-.022],[1,-.27],0xb49775)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function createTreeWells(scene, records) {
  const batches = []
  for (const well of [true,false]) {
    const sites = []
    for (const {x,z,kind,well:tree,bed} of records) {
      if (!(well ? tree : bed)) continue
      const r = well ? (kind==='oak' ? 1.33 : 1.13) : .61
      const matrix = new THREE.Matrix4().makeScale(r,1,r)
      // Shear the horizontal axes onto the local slope, keeping faces vertical.
      matrix.elements[1] = .5*(heightAt(x+r,z)-heightAt(x-r,z))
      matrix.elements[9] = .5*(heightAt(x,z+r)-heightAt(x,z-r))
      matrix.setPosition(x,heightAt(x,z),z)
      sites.push({x,z,matrix})
    }
    if (!sites.length) continue
    const material = new THREE.MeshLambertMaterial({map:surface(well),vertexColors:true})
    const mesh = new THREE.InstancedMesh(edging(well),material,sites.length)
    mesh.name = well ? 'Tree wells' : 'Foundation beds'
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(mesh)
    batches.push({sites,mesh,range:well ? 110 : 68})
  }
  return eye => {
    for (const {sites,mesh,range} of batches) {
      const limit = (range*quality.detail)**2
      mesh.count = 0
      for (const {x,z,matrix} of sites) {
        if ((eye.x-x)**2+(eye.z-z)**2 < limit) mesh.setMatrixAt(mesh.count++,matrix)
      }
      mesh.visible = mesh.count>0
      if (!mesh.visible) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
