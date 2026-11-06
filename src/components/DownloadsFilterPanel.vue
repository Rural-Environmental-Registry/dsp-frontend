<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faSearch } from '@fortawesome/free-solid-svg-icons'
import SearchableSelectInputComponent from '@/components/SearchableSelectInputComponent.vue'
import {
  resolveDownloadsUiConfig,
  type DownloadsUiConfig,
} from '@/config/downloadsUi'
import type { SelectOption } from '@/config/searchHierarchy'
import { getInstallationConfig } from '@/services/configService'
import { getTerritoryOptions } from '@/services/territoryService'
import { territoryOptionsToSelectOptions } from '@/adapters/selectOptionAdapters'
import LoadingDotsComponent from '@/components/LoadingDotsComponent.vue'

export interface DownloadsFilterPayload {
  level1: string
  level2: string
  level3: string
  theme: string
}

const props = withDefaults(
  defineProps<{
    themeOptions?: SelectOption[]
  }>(),
  {
    themeOptions: () => [],
  },
)

const emit = defineEmits<{
  search: [payload: DownloadsFilterPayload]
  clear: []
  'selection-change': [payload: DownloadsFilterPayload]
}>()

const ui = ref<DownloadsUiConfig>(resolveDownloadsUiConfig())

const loadingRoot = ref(false)
const loadingChildren = ref(false)
const loadError = ref('')

const level1Options = ref<SelectOption[]>([])
const level2Options = ref<SelectOption[]>([])
const level3Options = ref<SelectOption[]>([])

const level1Id = ref('')
const level2Id = ref('')
const level3Id = ref('')
const themeId = ref('')

const level1Disabled = computed(() => loadingRoot.value || loadingChildren.value)
const level2Disabled = computed(
  () => !level1Id.value || loadingRoot.value || loadingChildren.value,
)
const level3Disabled = computed(
  () => !level2Id.value || loadingRoot.value || loadingChildren.value,
)
const themeDisabled = computed(() => loadingRoot.value)
const searchDisabled = computed(
  () => !level2Id.value || loadingRoot.value || loadingChildren.value,
)

const canClearFilters = computed(
  () =>
    Boolean(level1Id.value) ||
    Boolean(level2Id.value) ||
    Boolean(level3Id.value) ||
    Boolean(themeId.value),
)

function currentPayload(): DownloadsFilterPayload {
  return {
    level1: level1Id.value,
    level2: level2Id.value,
    level3: level3Id.value,
    theme: themeId.value,
  }
}

function emitSelection(): void {
  emit('selection-change', currentPayload())
}

onMounted(() => {
  void bootstrap()
})

async function bootstrap(): Promise<void> {
  const installation = await getInstallationConfig()
  ui.value = resolveDownloadsUiConfig(installation)
  await loadLevel1()
}

async function loadLevel1(): Promise<void> {
  loadingRoot.value = true
  loadError.value = ''
  try {
    const options = await getTerritoryOptions('level1')
    level1Options.value = territoryOptionsToSelectOptions(options)
  } catch (error) {
    console.error(error)
    loadError.value = 'We could not load the search options.'
    level1Options.value = []
  } finally {
    loadingRoot.value = false
  }
}

async function loadLevel2Options(parentId: string): Promise<void> {
  loadingChildren.value = true
  try {
    const options = await getTerritoryOptions('level2', parentId)
    level2Options.value = territoryOptionsToSelectOptions(options)
  } catch (error) {
    console.error(error)
    level2Options.value = []
  } finally {
    loadingChildren.value = false
  }
}

async function loadLevel3Options(parentId: string): Promise<void> {
  loadingChildren.value = true
  try {
    const cities = await getTerritoryOptions('level3', parentId)
    level3Options.value = territoryOptionsToSelectOptions(cities)
  } catch (error) {
    console.error(error)
    level3Options.value = []
  } finally {
    loadingChildren.value = false
  }
}

function handleSearch(): void {
  if (!level2Id.value) return
  emit('search', currentPayload())
}

function handleClearFilters(): void {
  level1Id.value = ''
  level2Id.value = ''
  level3Id.value = ''
  themeId.value = ''
  level2Options.value = []
  level3Options.value = []
  emit('clear')
}

watch(level1Id, async (value) => {
  level2Id.value = ''
  level3Id.value = ''
  themeId.value = ''
  level2Options.value = []
  level3Options.value = []

  if (!value) {
    emitSelection()
    return
  }

  await loadLevel2Options(value)
  emitSelection()
})

watch(level2Id, async (value) => {
  level3Id.value = ''
  themeId.value = ''
  level3Options.value = []

  if (!value) {
    emitSelection()
    return
  }

  await loadLevel3Options(value)
  emitSelection()
})

watch(level3Id, () => emitSelection())
watch(themeId, () => emitSelection())
</script>

<template>
  <section class="filter-panel" aria-labelledby="downloads-filter-title">
    <div class="filter-panel__inner">
      <div class="filter-header">
        <h2 id="downloads-filter-title" class="filter-title">{{ ui.formTitle }}</h2>

        <div class="status-msg" aria-live="polite">
          <LoadingDotsComponent v-if="loadingRoot || loadingChildren" />
          <template v-else-if="loadError">
            <span class="status-msg--error" role="alert">{{ loadError }}</span>
            <button type="button" class="br-button secondary small retry-button" @click="loadLevel1">
              Try again
            </button>
          </template>
        </div>
      </div>

      <div v-if="!loadError" class="filter-fields">
        <div class="territory-row">
          <div class="territory-field">
            <SearchableSelectInputComponent
              id="download-level1"
              v-model="level1Id"
              :label="ui.level1Label"
              :placeholder="ui.level1Placeholder"
              :items="level1Options"
              :disabled="level1Disabled"
            />
          </div>

          <div class="territory-field">
            <SearchableSelectInputComponent
              id="download-level2"
              v-model="level2Id"
              :label="ui.level2Label"
              :placeholder="ui.level2Placeholder"
              :items="level2Options"
              :disabled="level2Disabled"
            />
          </div>

          <div class="territory-field">
            <SearchableSelectInputComponent
              id="download-level3"
              v-model="level3Id"
              :label="ui.level3Label"
              :placeholder="ui.level3Placeholder"
              :items="level3Options"
              :disabled="level3Disabled"
            />
          </div>
        </div>

        <div class="filters-row">
          <div class="filter-field filter-field--theme">
            <SearchableSelectInputComponent
              id="download-theme"
              v-model="themeId"
              :label="ui.themeLabel"
              :placeholder="ui.themePlaceholder"
              :items="themeOptions"
              allow-empty-selection
              :disabled="themeDisabled"
            />
          </div>
          <div class="filter-actions">
            <button
              type="button"
              class="br-button primary"
              :disabled="searchDisabled"
              @click="handleSearch"
            >
              <FontAwesomeIcon :icon="faSearch" class="mr-2" />
              {{ ui.searchButton }}
            </button>
            <button
              type="button"
              class="br-button inverted"
              :disabled="!canClearFilters"
              @click="handleClearFilters"
            >
              {{ ui.clearButton }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.filter-panel {
  width: 100%;
  background: var(--dsp-filter-bg);
  margin-bottom: 12px;
}

.filter-panel__inner {
  margin-inline: min(26px, 3vw);
  padding-block: 16px;
}

.filter-title {
  margin: 0;
  font-size: 20px;
  font-weight: 400;
  line-height: 1.3;
  color: #333;
}

.filter-fields {
  --field-gap: 24px;
  display: flex;
  flex-direction: column;
  gap: var(--field-gap);
  padding-top: 16px;
}

.territory-row,
.filters-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--field-gap);
}

.territory-field {
  flex: 1 1 0;
  min-width: 0;
}

/* Same width as one territory column, so both rows share the grid. */
.filter-field--theme {
  flex: 0 1 calc((100% - 2 * var(--field-gap)) / 3);
  min-width: 240px;
}

.filter-actions {
  display: flex;
  justify-content: flex-start;
  align-items: flex-end;
  gap: 16px;
  min-width: 200px;
}

.filter-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
}

/* Fixed height: showing/hiding loading or errors must not shift the fields. */
.status-msg {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-height: 20px;
  font-size: 14px;
  line-height: 20px;
  color: var(--dsp-text-muted);
}

.status-msg--error {
  color: var(--dsp-error);
}

@media screen and (max-width: 950px) {
  .territory-field,
  .filter-field--theme {
    min-width: 100%;
    flex: 1 1 100%;
  }
}
</style>
