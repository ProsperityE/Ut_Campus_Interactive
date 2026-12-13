import * as THREE from 'three'

// Seamless running bond. Mortar, pores and iron stains are small compared
// with the blocks, so mipmaps blend them out before the larger colour shifts.
function stoneMap(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  let seed=1937
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(let row=0;row<8;row++) for(let col=0;col<4;col++){
    const x=col*128+(row%2)*64,y=row*64
    const v=222+rand()*31
    const color='rgb('+v+','+(v-2)+','+(v-6*rand())+')'
    for(const u of [x,x-512]){
      ctx.fillStyle=color
      ctx.fillRect(u,y,128,64)
      ctx.fillStyle='#60452483'
      ctx.fillRect(u,y,128,1.65)
      ctx.fillRect(u,y,1.65,64)
      ctx.fillStyle='#fffce7ce'
      ctx.fillRect(u+2,y+2,126,1.7)
    }
  }
  for(let k=0;k<62000;k++){
    ctx.fillStyle=rand()<.5?'#57361826':'#fffce749'
    ctx.fillRect(rand()*512,rand()*512,.5+rand()*2,rand()*1.8)
  }
  const map=new THREE.CanvasTexture(canvas)
  map.wrapS=map.wrapT=THREE.RepeatWrapping
  map.anisotropy=8
  return map
}

export function dressMain(stones,glass) {
  const blocks=stoneMap()
  const darkness={value:0}
  function finish(mesh,glazed) {
    mesh.material.customProgramCacheKey=()=>glazed?'reading-glass':'austin-limestone'
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.blocks={value:blocks}
      shader.uniforms.darkness=darkness
      shader.vertexShader='varying vec3 vLocal;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vLocal=position;')
      shader.fragmentShader='varying vec3 vLocal; uniform sampler2D blocks; uniform float darkness;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=vLocal;
          vec3 N=normalize(vNormal);
          vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
          vec2 uv=face.y>.75?p.xz:vec2(face.x>face.z?p.z:p.x,p.y);
          ${glazed ? `
            vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),N),viewMatrix);
            float sky=smoothstep(-.19,.5,ray.y+.09*sin(ray.x*21.));
            float room=fract(sin(dot(floor(uv/vec2(3.78,3.)),vec2(27.6,54.6)))*4371.);
            diffuseColor.rgb*=.51+.35*room;
            totalEmissiveRadiance=vec3(.18,.36,.55)*sky*(1.-darkness)*.62
              + darkness*vec3(.91,.49,.125)*smoothstep(.39,.78,room);
          ` : `
            vec3 grain=texture2D(blocks,uv/4.).rgb;
            float soot=.74+.26*smoothstep(0.,1.9,p.y);
            soot*=1.-.28*exp(-abs(p.y-12.9)*2.1);
            soot*=1.-.19*exp(-abs(p.y-5.)*3.);
            float stone=smoothstep(.21,.55,diffuseColor.g);
            diffuseColor.rgb*=mix(vec3(1.),grain*grain*soot*1.07,stone);
            if(p.z>37.8 && p.z<39.5 && p.y<13.)diffuseColor.rgb*=.61;
          `}
        `)
    }
  }
  stones.forEach(mesh=>finish(mesh,false))
  finish(glass,true)
  return darkness
}
