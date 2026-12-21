import { ref } from 'vue'

// where the tab highlight sat last. the header is rebuilt when the tab changes, so the highlight
// starts from here and slides to the new tab
export const thumb = ref({ left: 0, width: 0 })
