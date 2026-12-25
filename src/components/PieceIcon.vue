<script setup>
defineProps({
  piece: { type: Object, default: null }, // null is an empty square
  size: { type: String, default: '1.4em' },
  tone: { type: String, required: true }, // the square under it: light or dark
})
</script>

<template>
  <span class="cg-wrap piece-icon" :class="`on-${tone}`" :style="{ width: size, height: size }" :title="piece ? `${piece.color} ${piece.role}` : 'empty'">
    <piece v-if="piece" :class="[piece.role, piece.color]" />
  </span>
</template>

<style scoped>
.piece-icon {
  display: inline-block;
  vertical-align: middle;
  flex: none;
  padding: 1px;
  border-radius: 6px;
}
.piece-icon piece {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
