"""Fixed visual regression views. With Vite running, python3 tools/views.py <folder>."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json, sys
views = [
    ('01-south-mall',[-14,3.3,173],[2,31,0]),
    ('02-main',[-4,3,65],[-1,8,38]),
    ('03-speedway',[194,3.1,237],[209,5,65]),
    ('04-union',[-220,3.3,-28],[-171,7,-73]),
    ('05-stadium',[515,4,310],[548,18,238]),
    ('06-campus',[341,1260,325],[341,0,105]),
    ('07-night',[-14,3.3,173],[2,31,0]),
]
if sys.argv[1] in ('corridors','phase3'):
    views = [
        ('01-union-to-tower',[-178,3.6,32],[0,35,0]),
        ('02-speedway',[194,3.1,237],[209,5,65]),
        ('03-main-mall',[-10,3.5,117],[0,31,0]),
        ('04-eer-lawn',[293,3.5,-248],[361,18,-242]),
        ('05-gregory',[188,3.2,252],[234,9,256]),
    ]
if sys.argv[1]=='fix-round':
    views += [
        ('08-fac-walkway',[-63,3,-61],[-140,5,-69]),
        ('09-union-guadalupe',[-188,3.6,-38],[-305,20,-84]),
        ('10-terrain',[-12,12,263],[-6,5,111]),
    ]
if sys.argv[1]=='details':
    views = [
        ('08-bowl',[732,174,85],[653,17,262]),
        ('09-fountain',[-21.8,3.6,264],[-21,3.3,242]),
        ('10-waller',[455,4.5,263],[471,1.8,295]),
        ('11-turtle',[-5,1.6,-68],[-9,1,-80]),
    ]
era_review = sys.argv[1]=='eras'
if era_review:
    views = [v for v in views if v[0][:2] in ('01','03','05','06')]
    details = {
        '1883': [
            ('old-main',[-49,4.1,69],[-23,12.5,12]),
            ('07-gaslight',[-26,3.3,84],[-23,10,12]),
        ],
        '1969': [
            ('memorial-bowl',[673,118,430],[653,5,222]),
            ('lbj-cranes',[920,6,105],[973,24,23]),
            ('07-night',[-14,3.3,173],[2,31,0]),
        ],
        'today': [
            ('memorial-bowl',[673,118,430],[653,5,222]),
            ('07-night',[-14,3.3,173],[2,31,0]),
        ]
    }
study = sys.argv[1] in ('landmarks/before','landmarks/after')
if study:
    views = [
        ["eer",[284,3.5,-251.6],[364,18,-245]],
        ["gea",[13,2.5,-139],[17,7,-179]],
        ["unb",[-203,2.3,44],[-178,8,10]],
        ["gre",[188,3,252],[234,9,256]],
        ["pcl",[194,3,279],[129,10,351]],
        ["btl",[-37,2.5,88],[-74,6.5,77]],
        ["wel",[156,3.2,-142],[154,6,-119]],
        ["gdc",[213,2.7,-68],[250,12,-36]],
        ["fac",[-163,3,45],[-95,12,-8]],
        ["lbj",[914,4,77],[972,21,23]],
        ["hrc",[-118,2.6,158],[-155,8,199]],
        ["sac",[15,76,6],[282,6,129]],
    ]
    if len(sys.argv)>2: views = [v for v in views if v[0] in sys.argv[2:]]
if sys.argv[1]=='heights':
    # Today, with in-game vegetation. Oblique overview uses the longer
    # visibility range of the other campus overview captures.
    views = [
        ('01-south-mall',[-22,4.2,266],[1.75,27,0]),
        ('02-speedway',[221,3,-60],[196,10,218]),
        ('03-drag',[-216,5,-95],[-244,14,260]),
        ('06-overview',[-226,257,617],[88,4,0]),
    ]
    if len(sys.argv)>2:
        views=[v for v in views if v[0] in sys.argv[2:]]
out=Path('screenshots')/('landmarks' if study else sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    pg=b.new_page(viewport={'width':1080,'height':675})
    errors=[]
    def error(e):
        print(e,flush=True)
        errors.append(str(e))
    pg.on("console", lambda m: error(m.text) if m.type=='error' else None)
    pg.on("pageerror",error)
    pg.on("response",lambda r:error([r.status,r.url]) if r.status>=400 else None)
    pg.add_init_script("""const realRAF=requestAnimationFrame
    window.requestAnimationFrame=fn=>realRAF(t=>{if(fn.name!=='tick')fn(t)})""")
    pg.goto('http://localhost:5173/?debug')
    pg.wait_for_function('!!window.campusGame',timeout=90000)
    pg.evaluate("""() => {
      const g=window.campusGame, {renderer,scene,player,camera,sky}=g
      player.update=()=>{}
      scene.getObjectByName('Bevo').visible=false
      const render=renderer.render.bind(renderer), fog=scene.fog, gl=renderer.getContext()
      window.shot=([id,pos,focus,sample])=>{
        const study=id.length===3
        const bird=id.startsWith('06'), night=id.startsWith('07')
        sky.setHour(night || id==='fac' ? 22 : 10)
        camera.fov=({'old-main':39,sac:13,wel:46,unb:57,pcl:36,fac:47,eer:42})[id]||58
        if (window.skylineReview) camera.fov=({'01-south-mall':42,'02-speedway':54,'03-drag':49,'06-overview':55})[id]
        const h=g.heightAt?.(pos[0],pos[2])||0
        player.position.set(pos[0],h+.08,pos[2])
        const eye=pos[1]+h
        camera.position.set(pos[0],bird?0:eye,pos[2])
        camera.lookAt(focus[0],focus[1]+(g.heightAt?.(focus[0],focus[2])||0),focus[2])
        camera.userData.overview=bird
        camera.near=bird?10:.22
        camera.far=bird?3300:2100
        camera.updateProjectionMatrix()
        // Overhead uses horizontal distances for detail selection and a longer fog range.
        renderer.render=(s,c)=>{
          // Architectural elevations use identical unobscured sightlines.
          if(study) scene.traverse(o=>{
            if(o.isInstancedMesh && o.material?.alphaTest>.4)o.visible=false
          })
          if(bird){
            c.position.y=eye;c.lookAt(...focus);scene.fog.near=1150;scene.fog.far=2450
            scene.traverse(o=>{if(o.userData.shell || o.geometry?.userData.shellCount || (o.renderOrder>=9 && o.renderOrder<=11))o.visible=true})
            scene.children.find(o=>o.renderOrder===-1000)?.position.copy(c.position)
          } else {fog.near=near;fog.far=far}
          render(s,c)
        }
        const near=window.baseNear??=fog.near,far=window.baseFar??=fog.far
        const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        g.render(0)
        const jpeg=renderer.domElement.toDataURL('image/jpeg',.92)
        const times=[]
        for(let n=0;n<sample;n++){
          camera.position.y=bird?0:eye
          const t=performance.now()
          g.render(1/60);sync();times.push(performance.now()-t)
        }
        return [jpeg,renderer.info.render.calls,renderer.info.render.triangles,times]
      }
    }""")
    pg.evaluate("value => {window.skylineReview=value}", sys.argv[1]=='heights')
    results=[]
    shots = [(None,*view) for view in views]
    if era_review:
        shots = [(era,*view) for era,extra in details.items() for view in views+extra]
        if len(sys.argv)>2:
            shots = [s for s in shots if s[0]+'/'+s[1] in sys.argv[2:]]
    if not shots:
        raise SystemExit('No matching views')
    samples = int(sys.argv[2]) if not (study or era_review or sys.argv[1]=='heights') and len(sys.argv)>2 else 0
    current = 'today'
    for era,name,pos,focus in shots:
        if era and era!=current:
            pg.evaluate("id=>window.campusGame.setEra(id)",era)
            current=era
        jpg,c,t,ms=pg.evaluate("a=>shot(a)",[name,pos,focus,samples])
        if era: path = out/era/(name+'.jpg')
        elif study: path = out/name/(sys.argv[1].split('/')[1]+'.jpg')
        else: path = out/(name+'.jpg')
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(base64.b64decode(jpg.split(',')[1]))
        results.append([str(path.relative_to(out)) if era else name,c,t,ms])
        print(results[-1],flush=True)
    b.close()
    assert not errors,errors
    print("No console, request or script errors.")
    if ms: (out/'frames.json').write_text(json.dumps(results,indent=2)+'\n')
