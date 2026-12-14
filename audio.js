let ctx, buffer, shore
function noise(filter, freq, gain, duration, loop = false) {
  let s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    t = ctx.currentTime
  s.buffer = buffer
  s.loop = loop
  f.type = filter
  f.frequency.value = freq
  g.gain.value = gain
  s.connect(f).connect(g).connect(ctx.destination)
  s.start(t, Math.random())
  if (!loop) {
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    s.stop(t + duration)
  }
  return g
}
function note(freq, end, duration, vol, offset = 0) {
  let s = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + offset
  s.frequency.setValueAtTime(freq, t)
  s.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.013)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  s.connect(g).connect(ctx.destination)
  s.start(t)
  s.stop(t + duration)
}
export function startAudio() {
  if (ctx) return
  ctx = new AudioContext()
  buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
  let data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  noise('lowpass', 510, 0.065, 0, true)
  shore = noise('bandpass', 1700, 0.012, 0, true)
  function birds() {
    for (let i = 0; i < 3; i++) note(2420 + i * 180, 3500 - i * 120, 0.14, 0.009, i * 0.156)
    setTimeout(birds, 4800 + Math.random() * 9400)
  }
  birds()
  document.onvisibilitychange = () => (document.hidden ? ctx.suspend() : ctx.resume())
}
export function sound(type, z) {
  if (!ctx) return
  if (type === 'step') {
    noise('lowpass', 1200, 0.132, 0.113)
    note(133, 59, 0.092, 0.051)
  } else if (type === 'jump') note(295, 667, 0.18, 0.039)
  else if (type === 'land') {
    noise('lowpass', 870, 0.3, 0.19)
    note(131, 40, 0.16, 0.09)
  } else
    shore.gain.setTargetAtTime(0.006 + Math.min(1, Math.max(0, (z - 30) / 22)) * 0.039, ctx.currentTime, 0.2)
}
