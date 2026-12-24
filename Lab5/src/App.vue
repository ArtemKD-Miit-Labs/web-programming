<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { books, load, subscribe } from './storage'
import CasesTab from './components/CasesTab.vue'
import Records from './components/Records.vue'
import DataTab from './components/DataTab.vue'
import HelpTab from './components/HelpTab.vue'

const tabs = { cases: 'Дела', ...books, data: 'Данные', help: 'Справка' }
const tab = ref('cases')
const db = ref(null)
const error = ref('')
let unsubscribe

async function refresh() {
  try {
    db.value = await load()
    error.value = ''
  } catch (e) {
    db.value = null
    error.value = e.message
    tab.value = 'data'
  }
}

onMounted(() => {
  refresh()
  unsubscribe = subscribe(refresh)
})
onUnmounted(() => unsubscribe())
</script>

<template>
  <header>
    <h1>Архив дел уголовного розыска</h1>
    <nav aria-label="Разделы архива">
      <button v-for="(label, key) in tabs" :key="key"
        :aria-current="tab === key ? 'page' : null"
        :disabled="!db && !['data', 'help'].includes(key)"
        @click="tab = key">{{ label }}</button>
    </nav>
  </header>
  <main>
    <p v-if="error" role="alert">{{ error }}
      <button @click="refresh">Повторить</button>
    </p>
    <HelpTab v-if="tab === 'help'" />
    <DataTab v-else-if="tab === 'data'" :db="db" @reload="refresh" />
    <p v-else-if="!db">Загрузка…</p>
    <CasesTab v-else-if="tab === 'cases'" :db="db" @update="db = $event" />
    <Records v-else :key="tab" :db="db" :kind="tab" :rows="db[tab]"
      @update="db = $event" />
  </main>
</template>
