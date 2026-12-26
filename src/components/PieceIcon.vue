<script setup>
import { SHAPES } from '../lib/shapes.js'

// one piece with nothing behind it, as large as --piece
defineProps({ piece: { type: Object, required: true } })
</script>

<template>
  <span class="cg-wrap piece-icon">
    <!-- a line along the shape, so that it is as wide and as round everywhere -->
    <svg class="shape" aria-hidden="true" viewBox="0 0 45 45"><path :d="SHAPES[piece.role]" /></svg>
    <piece :class="[piece.role, piece.color]" />
  </span>
</template>

<style scoped>
.piece-icon {
  position: relative;
  display: block;
  flex: none;
  width: var(--piece, 2.5rem);
  height: var(--piece, 2.5rem);
}
.shape {
  display: var(--shape, none);
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: var(--signal);
  stroke: var(--signal);
  stroke-width: 5.5;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.piece-icon piece {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  will-change: auto;
  filter: var(--outline);
}
</style>
