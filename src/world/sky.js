import * as THREE from 'three'
const {smoothstep, lerp} = THREE.MathUtils
const tau = Math.PI * 2

// Bake a tileable bank of fair-weather clouds. Each puff has a sunlit edge,
// a cool shaded underside and a translucent fringe.
function clouds() {
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  let seed = 1883
  const random = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296
  for (let i=0; i<42; i++) {
    const width = 68 + random()*265, x = random()*canvas.width, y = 315 + random()*390
    if (Math.abs(x-2048) < 215 && y < 585) continue
    const h = width*(0.14 + 0.18*random())
    const puffs = []
    for (let j=0; j<42; j++) {
      const t = random()*2-1
      const scale = 1-Math.abs(t)**1.2
      const size = (0.16 + random()*0.48) * (scale + 0.22)
      puffs.push([x+t*width*0.57, y-h*scale*random()*0.8, h*size])
    }
    for (const [px,py,r] of puffs) {
      for (const offset of [-canvas.width,0,canvas.width]) {
        const u = px+offset
        if (u+r*2 < 0 || u-r*2 > canvas.width) continue
        const grad = ctx.createLinearGradient(0,py-r,0,y+r*0.4)
        grad.addColorStop(0,'#fffcf4e0')
        grad.addColorStop(0.32,'#fffdf7b8')
        grad.addColorStop(0.83,'#e4e9f094')
        grad.addColorStop(1,'#c2dcee39')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.ellipse(u,py,1.7*r,r,0,0,tau)
        ctx.fill()
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function skyDome() {
  const uniforms = {
    cloud: {value: clouds()}, drift: {value: 0}, day: {value: 1}, sunset: {value: 0},
    sun: {value: new THREE.Vector3()}, haze: {value: new THREE.Color()},
  }
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      uniform vec3 sun, haze;
      uniform float day, sunset, drift;
      uniform sampler2D cloud;
      varying vec3 dir;
      float hash(vec2 p) {
        vec3 p3 = fract(p.xyx * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      void main() {
        vec3 v = normalize(dir);
        float height = max(v.y, 0.);
        float elevation = asin(height);
        float azimuth = atan(v.x,-v.z);
        vec3 zenith = mix(vec3(.004,.009,.045),vec3(.028,.297,.774),day);
        zenith = mix(zenith,vec3(.178,.155,.37),.64*sunset);
        vec3 sky = mix(haze,zenith,1. - exp(-height*4.3));
        float glow = max(dot(v,sun),0.);
        sky += pow(glow, 10.) * vec3(.18,.13,.08) * day;
        sky += smoothstep(.9996,.9998,glow) * vec3(1.,.93,.68) * day;
        if (day < 1.) {
          vec2 star = vec2(azimuth, elevation)*184.;
          float size = hash(floor(star));
          sky += (1. - day) * smoothstep(.08,.36,height) * step(.994,size)
               * (1.-smoothstep(.02,.23,length(fract(star)-.5)));
          float moon = max(dot(v,normalize(vec3(-.36,.41,-1.))),0.);
          sky += (smoothstep(.9995,.99965,moon) + .11*pow(moon,66.)) * (1.-day);
        }
        vec4 clouds = texture2D(cloud,vec2(.5+azimuth/6.2831853 + drift, elevation/.93));
        vec3 tint = mix(vec3(.037,.056,.126),vec3(1.),day);
        tint = mix(tint,vec3(1.,.46,.24),sunset);
        sky = mix(sky,clouds.rgb*tint,clouds.a*.87*smoothstep(.03,.17,height));
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1700, 48, 28), material)
  mesh.renderOrder = -1000
  mesh.frustumCulled = false
  return mesh
}

export function createSky(scene, hour = 10) {
  const dome = skyDome()
  const u = dome.material.uniforms
  const sun = new THREE.DirectionalLight()
  const hemi = new THREE.HemisphereLight()
  scene.add(dome, sun, sun.target, hemi)
  scene.fog = new THREE.Fog(0xd2eafb,120,800)
  sun.castShadow = true
  Object.assign(sun.shadow.camera,{left:-72,right:72,top:72,bottom:-72,near:1,far:370})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.065
  const dayHaze = new THREE.Color(0xe2f3ff), duskHaze = new THREE.Color(0xff9a62)
  const nightHaze = new THREE.Color(0x344779)
  let jump, time = 0
  const clock = {hour, night: 0}

  function toggle() {
    const night = jump ? !jump.night : clock.night < 0.5
    const target = night ? 22 : 10
    jump = {from: hour, to: target + 24*Math.round((hour-target)/24), age: 0, night}
  }

  function update(dt, camera, player) {
    if (jump) {
      jump.age += dt
      hour = lerp(jump.from, jump.to, smoothstep(jump.age,0,1.08))
      if (jump.age >= 1.08) jump = null
    } else {
      hour += dt / 10
    }
    time += dt
    const a = (hour - 6) * tau / 24
    const height = Math.sin(a)
    const day = smoothstep(height,-0.18,0.33)
    const sunset = 1-smoothstep(Math.abs(height-0.075),0,0.33)
    const direction = u.sun.value.set(Math.cos(a),Math.abs(height)+0.11,0.76).normalize()
    dome.position.copy(camera.position)
    u.drift.value = time * 0.00036
    u.day.value = day
    u.sunset.value = sunset
    u.haze.value.copy(nightHaze).lerp(dayHaze,day).lerp(duskHaze,0.83*sunset)
    scene.fog.color.copy(u.haze.value)
    sun.color.setRGB(1,0.89-0.44*sunset,0.73-0.48*sunset).lerp(nightHaze,1-day)
    sun.intensity = lerp(0.65,2.05,day)
    hemi.color.setRGB(0.78,0.9,1).lerp(nightHaze,0.76*(1-day))
    hemi.groundColor.setRGB(0.8,0.62,0.47).lerp(nightHaze,1-day)
    hemi.intensity = lerp(1.0,1.94,day)
    sun.target.position.set(Math.round(player.x),0,Math.round(player.z))
    sun.position.copy(sun.target.position).addScaledVector(direction,201)
    clock.night = 1-day
    clock.hour = (hour%24 + 24)%24
    return clock
  }
  return {update, toggle, clock}
}
