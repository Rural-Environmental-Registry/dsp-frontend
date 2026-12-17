import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

/** Open/close state shared by the custom select dropdowns (outside click, Escape, disabled). */
export function useDropdown(disabled: () => boolean) {
  const open = ref(false)
  const filterText = ref('')
  const rootRef: Ref<HTMLElement | null> = ref(null)
  const triggerRef: Ref<HTMLElement | null> = ref(null)

  function close(): void {
    open.value = false
    filterText.value = ''
  }

  function toggle(): void {
    if (disabled()) {
      return
    }
    open.value = !open.value
    if (open.value) {
      filterText.value = ''
    }
  }

  function onEscape(): void {
    if (!open.value) {
      return
    }
    close()
    triggerRef.value?.focus()
  }

  function onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null
    if (!rootRef.value || !target || rootRef.value.contains(target)) {
      return
    }
    close()
  }

  watch(disabled, (isDisabled) => {
    if (isDisabled) {
      close()
    }
  })

  onMounted(() => document.addEventListener('click', onDocumentClick))
  onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))

  return { open, filterText, rootRef, triggerRef, close, toggle, onEscape }
}
