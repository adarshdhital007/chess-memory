import { ref, computed, onBeforeUnmount } from 'vue'

// raf based, so the time stays accurate when frames drop
export function useCountdown(onExpire) {
  const remaining = ref(0)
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
    remaining.value = seconds * 1000
    endAt = performance.now() + remaining.value
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(frame)
  }

  const secondsLeft = computed(() => Math.ceil(remaining.value / 1000))

  onBeforeUnmount(stop)

  return { start, stop, secondsLeft }
}
