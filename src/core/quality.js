// Never allocate more than 3 MP for the main view, even on high-DPI screens.
// Sustained slow frames step down faster than the recovery back up.
export function createQuality(renderer, camera) {
  let maximum, ratio, seconds = 0, frames = 0
  function resize() {
    const width = innerWidth, height = innerHeight
    maximum = Math.min(1.5, devicePixelRatio, Math.sqrt(3000000 / (width * height)))
    ratio = maximum
    seconds = frames = 0
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(width, height, ratio)
  }
  resize()
  window.addEventListener('resize', resize)
  return function sample(delta) {
    seconds += delta
    frames++
    // Ignore isolated stalls (first shader compilation, tab resume).
    if (seconds < 1.8 || frames < 12) return
    const fps = frames / seconds
    seconds = frames = 0
    const next = Math.min(maximum, Math.max(0.64, ratio + (fps < 35 ? -0.15 : fps > 56 ? 0.06 : 0)))
    if (next !== ratio) {
      ratio = next
      renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio)
    }
  }
}
