import { MathUtils } from 'three'

const controls = new Set([
  'KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
])

export function createInput(canvas) {
  const held = new Set()
  const touch = { turn: 0, forward: 0, gallop: false }
  const look = { yaw: 0, pitch: 0, zoom: 1 }
  let enabled = true
  let pointer = null
  let lastX, lastY
  let jump = false

  function setTouch(turn, forward, gallop) {
    touch.turn = turn
    touch.forward = forward
    touch.gallop = gallop
  }

  function clear() {
    if(pointer!==null && canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer)
    held.clear()
    pointer = null
    jump = false
    setTouch(0, 0, false)
  }

  window.addEventListener('blur', clear)
  window.addEventListener('keydown', event => {
    if (!enabled || !controls.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.target.closest?.('input, textarea, select, [contenteditable=true]')) return
    if (event.code === 'Space' && event.target.closest?.('button')) return
    event.preventDefault()
    held.add(event.code)
    if (event.code === 'Space' && !event.repeat) jump = true
  })
  window.addEventListener('keyup', event => held.delete(event.code))

  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', event => {
    if (!enabled || pointer !== null || event.button !== 0) return
    pointer = event.pointerId
    canvas.setPointerCapture(pointer)
    lastX = event.clientX
    lastY = event.clientY
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === pointer) pointer = null
  })
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return
    const scale = 3.5 / Math.min(canvas.clientWidth, canvas.clientHeight)
    look.yaw = MathUtils.euclideanModulo(look.yaw + (event.clientX - lastX) * scale + Math.PI, 2 * Math.PI) - Math.PI
    look.pitch = MathUtils.clamp(look.pitch - (event.clientY - lastY) * scale, -1, 0.48)
    lastX = event.clientX
    lastY = event.clientY
  })
  canvas.addEventListener('wheel', event => {
    if (!enabled) return
    event.preventDefault()
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
    look.zoom = MathUtils.clamp(look.zoom * Math.exp(delta * 0.001), 0.46, 1.8)
  }, { passive: false })

  function pressed(key, alt) {
    return Number(held.has(key) || held.has(alt))
  }

  function read(dt) {
    const turn = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') || touch.turn
    const forward = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') || touch.forward
    const gallop = pressed('ShiftLeft', 'ShiftRight') || touch.gallop
    const leap = jump
    jump = false
    if (pointer === null && (forward || turn)) {
      look.yaw = MathUtils.damp(look.yaw, 0, 5, dt)
      look.pitch = MathUtils.damp(look.pitch, 0, 4, dt)
    }
    return { turn, forward, gallop, jump: leap, look }
  }

  function setEnabled(state) {
    enabled = state
    if (!enabled) clear()
  }

  function reset() {
    clear()
    look.yaw = look.pitch = 0
    look.zoom = 1
    return look
  }

  return { read, setEnabled, setTouch, reset }
}
