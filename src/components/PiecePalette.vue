<script setup>
const props = defineProps({
  tool: { type: String, default: '' },
  big: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  redo: { type: Boolean, default: false },
})
const emit = defineEmits(['pick', 'drag', 'redo', 'clear'])

const ROLES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']
const COLORS = ['white', 'black']

function press(color, role, e) {
  const id = `${color}-${role}`
  emit('pick', props.tool === id ? 'move' : id)
  emit('drag', { color, role }, e)
}
</script>

<template>
  <div class="host" :class="{ big }">
  <div class="palette" :class="{ disabled }" :aria-disabled="disabled || undefined" :inert="disabled || undefined">
    <div class="pieces">
      <template v-for="color in COLORS" :key="color">
        <button
          v-for="role in ROLES"
          :key="role"
          class="spare cg-wrap"
          :class="{ active: tool === `${color}-${role}` }"
          :aria-label="`${color} ${role}`"
          :title="`${color} ${role}: tap squares to place, or drag onto the board`"
          @mousedown.prevent="press(color, role, $event)"
          @touchstart.prevent="press(color, role, $event)"
        >
          <piece :class="[role, color]" />
        </button>
      </template>
    </div>
    <div class="actions">
      <button v-if="redo" class="act" title="Start this same position again" @click="emit('redo')">Redo</button>
      <button class="act" title="Remove every piece from the board" @click="emit('clear')">Clear</button>
    </div>

  </div>
  </div>
</template>

<style scoped>
.palette.disabled {
  opacity: 0.4;
  filter: saturate(0.6);
}
.palette {
  transition: opacity 0.25s;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.4rem;
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: 12px;
  user-select: none;
  -webkit-user-select: none;
}
.pieces {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.3rem;
}
.spare {
  aspect-ratio: 1;
  padding: 7%;
  border: 1.5px solid transparent;
  border-radius: 8px;
  background: var(--surface-3);
  cursor: grab;
  touch-action: none;
  -webkit-touch-callout: none;
  transition:
    background 0.12s,
    border-color 0.12s,
    transform 0.12s;
}
.spare:hover {
  background: var(--surface-4);
}
.spare:active {
  transform: scale(0.94);
}
.spare.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.spare piece {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  background-size: cover;
  pointer-events: none;
}
.host.big {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  container-type: size;
}
.big .palette {
  --gap: 6px;
  --cols: 3;
  --rows: 4;
  flex: 1;
  flex-direction: column;
  gap: var(--gap);
  padding: var(--gap);
  border-radius: 14px;
}
/* wide strip under the board: 6 x 2 */
@container (min-aspect-ratio: 3/2) {
  .big .palette {
    --cols: 6;
    --rows: 2;
  }
}
/* tall column in the desktop panel: 2 x 6 */
@container (max-aspect-ratio: 1/2) {
  .big .palette {
    --cols: 2;
    --rows: 6;
  }
}
/* too little room to be useful: hide */
@container (max-height: 100px) {
  .big .palette {
    display: none;
  }
}
.big .pieces {
  flex: 1;
  min-height: 0;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
  gap: var(--gap);
}
.big .spare {
  aspect-ratio: auto;
  min-height: 0;
  padding: 8%;
  border-radius: 10px;
}
.big .spare piece {
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
}
.actions {
  display: flex;
  gap: 0.3rem;
}
.act {
  flex: 1;
  height: 40px;
  border-radius: 8px;
  background: var(--surface-3);
  color: var(--text-dim);
  font-weight: 650;
  font-size: 0.9rem;
}
.act:hover {
  background: var(--surface-4);
  color: var(--text);
}
.big .actions {
  flex: none;
  gap: var(--gap);
}
.big .act {
  height: 44px;
  border-radius: 10px;
}
</style>
