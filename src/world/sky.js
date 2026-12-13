import { quality } from '../core/quality.js'
import * as THREE from 'three'
const {smoothstep, lerp} = THREE.MathUtils
const tau = Math.PI * 2

// Bake cloud density once from six octaves of periodic value noise.
// The shader looks up a second sample toward the sun for self-shadow.
function clouds() {
  const width=2048, height=384
  const field=new Float32Array(width*height)
  let seed=1883, weight=.58
  const rand=()=> (seed=seed*48271%2147483647)/2147483647
  for(let octave=0;octave<6;octave++){
    const nx=26<<octave, ny=10<<octave
    const noise=Float32Array.from({length:nx*(ny+1)},rand)
    for(let y=0;y<height;y++){
      const v=y*ny/height, row=Math.floor(v)*nx
      const ty=smoothstep(v%1,0,1)
      for(let x=0;x<width;x++){
        const u=x*nx/width,tx=smoothstep(u%1,0,1)
        const a=row+Math.floor(u), b=row+(Math.floor(u)+1)%nx
        field[y*width+x]+=weight*lerp(lerp(noise[a],noise[b],tx),
          lerp(noise[a+nx],noise[b+nx],tx),ty)
      }
    }
    weight*=.52
  }
  const values=Uint8Array.from(field,v=>Math.round(Math.min(1,v)*255))
  const map=new THREE.DataTexture(values,width,height,THREE.RedFormat)
  map.wrapS=THREE.RepeatWrapping
  map.minFilter=THREE.LinearMipmapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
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
        vec3 zenith = mix(vec3(.006,.012,.044),vec3(.036,.226,.56),day);
        zenith = mix(zenith,vec3(.178,.155,.37),.64*sunset);
        vec3 sky = mix(haze,zenith,1. - exp(-height*5.8));
        float glow = max(dot(v,sun),0.);
        sky += pow(glow, 10.) * vec3(.18,.13,.08) * day;
        sky += smoothstep(.99985,.99996,glow) * vec3(6.,4.,2.) * day;
        if (day < 1.) {
          vec2 star = vec2(azimuth, elevation)*184.;
          float size = hash(floor(star));
          sky += (1. - day) * smoothstep(.08,.36,height) * step(.994,size)
               * (1.-smoothstep(.02,.23,length(fract(star)-.5)));
          float moon = max(dot(v,normalize(vec3(-.36,.41,-1.))),0.);
          sky += (smoothstep(.9995,.99965,moon) + .11*pow(moon,66.)) * (1.-day);
        }
        vec2 uv=vec2(.5+azimuth/6.2831853+drift,elevation/1.1);
        float density=texture2D(cloud,uv).r;
        float next=texture2D(cloud,uv+vec2(.004*sun.x,.024)).r;
        float cover=smoothstep(.653,.805,density)
            *smoothstep(.046,.18,height)*(1.-smoothstep(.55,.84,height));
        float rim=clamp((density-next)*5.+.46,0.,1.);
        vec3 tint=mix(vec3(.46,.61,.81),vec3(1.43,1.38,1.27),rim);
        tint=mix(vec3(.042,.058,.122),tint,day);
        tint=mix(tint,mix(vec3(.35,.18,.24),vec3(1.52,.66,.27),rim),sunset*.86);
        sky=mix(sky,tint,.91*cover);
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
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
  scene.fog = new THREE.Fog(0xd2eafb,54,780)
  sun.castShadow = true
  Object.assign(sun.shadow.camera,{left:-84,right:84,top:84,bottom:-84,near:1,far:370})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.autoUpdate=false
  let lastShadow=-Infinity
  const oldTarget=new THREE.Vector3()
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.065
  const dayHaze = new THREE.Color(0xd0e4f6), duskHaze = new THREE.Color(0xff9a62)
  const nightHaze = new THREE.Color(0x425386)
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
    const direction = u.sun.value.set(Math.cos(a),Math.abs(height)+0.09,0.62).normalize()
    dome.position.copy(camera.position)
    u.drift.value = time * 0.00036
    u.day.value = day
    u.sunset.value = sunset
    u.haze.value.copy(nightHaze).lerp(dayHaze,day).lerp(duskHaze,0.83*sunset)
    scene.fog.color.copy(u.haze.value)
    sun.color.setRGB(1,0.89-0.44*sunset,0.73-0.48*sunset).lerp(nightHaze,1-day)
    sun.intensity = lerp(.79,2.65,day)
    hemi.color.setRGB(0.78,0.9,1).lerp(nightHaze,0.76*(1-day))
    hemi.groundColor.setRGB(0.8,0.62,0.47).lerp(nightHaze,1-day)
    hemi.intensity = lerp(1.25,1.56,day)
    sun.target.position.set(Math.round(player.x),Math.floor(player.y),Math.round(player.z))
    if (sun.shadow.mapSize.x!==quality.shadow) {
      sun.shadow.map?.dispose()
      sun.shadow.map=null
      sun.shadow.mapSize.setScalar(quality.shadow)
      lastShadow=-Infinity
    }
    sun.shadow.needsUpdate=dt===0 || !!jump || time-lastShadow>=quality.interval ||
      oldTarget.distanceToSquared(sun.target.position)>2
    if(sun.shadow.needsUpdate){
      oldTarget.copy(sun.target.position)
      lastShadow=time
    }
    sun.position.copy(sun.target.position).addScaledVector(direction,201)
    clock.night = 1-day
    clock.hour = (hour%24 + 24)%24
    return clock
  }
  return {update, toggle, clock}
}
