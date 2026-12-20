import { ref, computed, onBeforeUnmount } from 'vue'

// raf based so the bar is smooth and time stays accurate when frames drop
export function useCountdown(onExpire) {
  const duration = ref(0)
  const remaining = ref(0)
  const running = ref(false)
  let endAt = 0
  let frame = 0

  function tick() {
    remaining.value = Math.max(0, endAt - performance.now())
    if (remaining.value === 0) {
      stop()
      onExpire?.()
      return
    }
    frame = requestAnimationFrame(tick)
  }

  function start(seconds) {
    stop()
    duration.value = seconds * 1000
    remaining.value = duration.value
    endAt = performance.now() + duration.value
    running.value = true
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    running.value = false
    cancelAnimationFrame(frame)
  }

  const elapsed = computed(() => duration.value - remaining.value)
  const progress = computed(() => (duration.value ? remaining.value / duration.value : 0))
  const secondsLeft = computed(() => Math.ceil(remaining.value / 1000))

  onBeforeUnmount(stop)

  return { start, stop, running, remaining, elapsed, progress, secondsLeft }
}
