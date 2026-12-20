import { ref } from 'vue'

// module level so it survives the session remount when a level is picked inside the sheet
export const sheetOpen = ref(false)
