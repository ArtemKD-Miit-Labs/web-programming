<script setup>
import { ref } from 'vue'
import { exportAll, importAll, reset } from '../storage'

defineProps({ db: Object })
const emit = defineEmits(['reload'])
const message = ref('')
const error = ref('')
const input = ref(null)

async function download() {
  const blob = new Blob([await exportAll()], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'backup-' + new Date().toLocaleDateString('sv-SE') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

async function run(action, file) {
  message.value = error.value = ''
  try {
    if (action === 'export') {
      await download()
      message.value = 'Копия подготовлена'
    } else {
      const source = file ? file.name : 'seed.json'
      if (!confirm('Заменить весь архив данными из ' + source + '?')) return
      if (file) await importAll(await file.text())
      else await reset()
      emit('reload')
      message.value = 'Архив загружен'
    }
  } catch (e) {
    error.value = e.message
  } finally {
    input.value.value = ''
  }
}
</script>

<template>
  <h2>Данные</h2>
  <section>
    <h3>Резервная копия</h3>
    <p v-if="db">Дел в архиве — {{ db.cases.length }}. Версия схемы — {{ db.version }}.</p>
    <p>Перед заменой данных сохраните текущий архив в файл JSON.</p>
    <div>
      <button :disabled="!db" @click="run('export')">Экспорт JSON</button>
      <input ref="input" type="file" accept=".json" hidden
        @change="input.files.length && run('import', input.files[0])">
      <button @click="input.click()">Импорт JSON</button>
    </div>
    <hr>
    <h3>Учебная база</h3>
    <p>Восстановление заменит все дела и справочники исходными записями.</p>
    <button @click="run('reset')">Восстановить из seed.json</button>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>
