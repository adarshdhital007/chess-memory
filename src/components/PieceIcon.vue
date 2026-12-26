<script setup>
// one piece with nothing behind it, as large as --piece
defineProps({ piece: { type: Object, required: true } })
</script>

<template>
  <span class="cg-wrap piece-icon"><piece :class="[piece.role, piece.color]" /></span>
</template>

<style scoped>
.piece-icon {
  display: block;
  flex: none;
  width: var(--piece, 2.5rem);
  height: var(--piece, 2.5rem);
}
.piece-icon piece {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  will-change: auto;
  filter: var(--outline);
}
</style>
