<script setup>
defineProps({
  piece: { type: Object, required: true },
  size: { type: String, default: '1.4em' },
})
</script>

<template>
  <span class="cg-wrap piece-icon" :style="{ width: size, height: size }" :title="`${piece.color} ${piece.role}`">
    <piece :class="[piece.role, piece.color]" />
  </span>
</template>

<style scoped>
.piece-icon {
  display: inline-block;
  vertical-align: middle;
  flex: none;
}
.piece-icon piece {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
