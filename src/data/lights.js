// The model has three banks of fifteen offices per face.
const glyphs={
  1:'010110010010111',2:'111001111100111',6:'111100111101111',9:'111101111001111'
}
export function pattern(text){
  return [...text].map(c=>glyphs[c]).join('000')
}
