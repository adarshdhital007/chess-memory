<script setup>
import { computed } from 'vue'
import PieceIcon from './PieceIcon.vue'

// one row for each kind of piece, white on the left and black on the right, with the squares they stand on.
// the same six rows are there while looking, while rebuilding and in the result, so nothing moves
const props = defineProps({
  items: { type: Array, required: true }, // [{ key, piece, mark, why }], mark is missed or extra
  spare: { type: Boolean, default: false }, // all kinds, to be picked up
  tool: { type: String, default: '' },
})
const emit = defineEmits(['press'])
const hover = defineModel('hover', { type: String, default: null })

const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']
const COLORS = ['white', 'black']
const squaresOf = (color, role) =>
  props.items.filter((i) => i.piece.color === color && i.piece.role === role).sort((a, b) => a.key.localeCompare(b.key))
const cells = computed(() => ROLES.flatMap((role) => COLORS.map((color) => ({ id: `${color}-${role}`, color, role, squares: squaresOf(color, role) }))))
const point = (key) => !props.spare && (hover.value = key)
</script>

<template>
  <div class="host">
    <div class="table" @mouseleave="point(null)">
      <component
        :is="spare ? 'button' : 'div'"
        v-for="c in cells"
        :key="c.id"
        class="cell"
        :class="{ spare, none: !spare && !c.squares.length }"
        :aria-label="spare ? `${c.color} ${c.role}` : null"
        :title="spare ? `${c.color} ${c.role}: tap squares to place, or drag onto the board` : null"
        v-on="spare ? { mousedown: (e) => emit('press', c, e), touchstart: (e) => emit('press', c, e) } : {}"
      >
        <span class="piece" :class="{ picked: tool === c.id }"><PieceIcon :piece="c" /></span>
        <span v-if="c.squares.length" class="squares wide">
          <span v-for="s in c.squares" :key="s.key" :class="s.mark" :title="s.why" @mouseenter="point(s.key)" @click="point(s.key)">{{ s.key }}</span>
        </span>
        <span v-else-if="spare" class="name">{{ c.role }}</span>
      </component>
    </div>
  </div>
</template>

<style scoped>
.host {
  flex: 1;
  min-height: 0;
  margin-left: -8px;
  padding-left: 8px;
  container-type: size;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--surface-3) transparent;
}
.table {
  --piece: clamp(1.6rem, 100cqh / 6 * 0.84, 3.5rem);
  height: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: minmax(min-content, 4.2rem);
  align-content: start;
  column-gap: 0.75rem;
}
.cell {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  padding: 0;
  text-align: left;
}
/* a kind that is not on the board */
.none {
  opacity: 0.2;
}
.cell.spare {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
/* the drawings have an empty edge, so they are moved to line up with the text above */
.piece {
  flex: none;
  margin-left: calc(var(--piece) * -0.12);
  pointer-events: none;
}
.squares {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, 1.85em);
  font-size: clamp(0.94rem, 4.6cqh, 1.05rem);
  font-weight: 600;
  line-height: 1.32;
}
.missed,
.extra {
  color: var(--bad);
}
.extra {
  text-decoration: line-through;
  text-decoration-thickness: 2px;
  opacity: 0.75;
}
.name {
  font-size: 0.98rem;
  color: var(--text-dim);
  text-transform: capitalize;
}
@media (hover: hover) {
  .spare:hover .name {
    color: var(--text);
  }
}
</style>
