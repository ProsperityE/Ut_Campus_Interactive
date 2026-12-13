// Fallback grid in centimetres relative to the Tower. The controls describe
// ridges, the valley and the rise to the Capitol, not survey measurements.
import {writeFileSync} from 'node:fs'

const origin = -1080, step = 20, size = 137
function model(x,z) {
  const ridge = Math.exp(-((x / 425)**2 + (z / 526)**2))
  const west = Math.exp(-(((x+480)/460)**2 + ((z+110)/690)**2))
  const east = Math.exp(-(((x-980)/320)**2 + ((z+75)/620)**2))
  const capitol = Math.exp(-(((x+150)/420)**2 + ((z-1250)/420)**2))
  const channel = 462 + 58*Math.sin(z/191) + Math.min(0,z+320)*.53
  const waller = Math.exp(-(((x-channel)/160)**2))
  return 20*ridge + 11*west + 12*east + 9*capitol - 6.2*waller - .008*z
}
const cm = []
for (let i=0; i<size**2; i++) {
  cm.push(Math.round(100*(model(origin+i%size*step,origin+Math.floor(i/size)*step)-model(0,0))))
}
writeFileSync(new URL('../data/relief.json',import.meta.url),
  JSON.stringify({source:'Approximate Austin hill profile, not surveyed',origin,step,size,cm})+'\n')
