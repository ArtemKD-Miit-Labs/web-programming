<script setup>
import { ref, computed, watch } from 'vue'
import { books, change } from '../storage'

const props = defineProps({ kind: String, db: Object, rows: Array })
const emit = defineEmits(['update', 'saved'])
const isCase = props.kind === 'cases'
const titles = { convict: 'Осуждённый', investigator: 'Следователь', article: 'Статья' }
const selected = ref('')
const draft = ref(null)
const original = ref(null)
const error = ref('')
const notice = ref('')
const current = computed(() => props.rows.find(r => r.id === selected.value))
const related = computed(() =>
  props.db.cases.filter(c => c[props.kind] === selected.value)
)

watch(() => props.rows, rows => {
  if (!current.value) selected.value = rows[0]?.id || ''
}, { immediate: true })

function label(row) {
  return row.code ? row.code + ' · ' + row.name : row.name
}

function lookup(row, field) {
  return label(props.db[field].find(item => item.id === row[field]))
}

function number(row) {
  return '№ ' + row.number + '/' + row.year
}

function edit(row) {
  original.value = row
  draft.value = row ? { ...row } : isCase ? { year: new Date().getFullYear() } : {}
  error.value = notice.value = ''
}

async function submit(remove) {
  const row = remove ? current.value : original.value
  if (remove && !confirm('Удалить ' + (isCase ? number(row) : label(row)) + '?')) return
  notice.value = error.value = ''
  try {
    const db = await change(props.kind, draft.value, row, remove)
    if (!remove) {
      selected.value = row?.id || db[props.kind].at(-1).id
      emit('saved')
    }
    emit('update', db)
    draft.value = null
    notice.value = remove ? 'Запись удалена' : 'Изменения сохранены'
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <div class="line">
    <h2>{{ isCase ? 'Реестр дел' : books[kind] }}</h2>
    <button :disabled="!!draft" @click="edit(null)">
      {{ isCase ? '+ Новое дело' : '+ Добавить' }}
    </button>
  </div>
  <slot />
  <div class="columns">
    <section>
      <div class="line">
        <h3 id="results">{{ isCase ? 'Список дел' : 'Список записей' }}</h3>
        <span>{{ rows.length }} из {{ db[kind].length }}</span>
      </div>
      <select v-if="rows.length" size="10" aria-labelledby="results"
        v-model="selected" :disabled="!!draft" @change="error = notice = ''">
        <option v-for="r in rows" :key="r.id" :value="r.id">
          {{ isCase ? number(r) + '　' + lookup(r, 'convict') : label(r) }}
        </option>
      </select>
      <p v-else>{{ db[kind].length ? 'Ничего не найдено' : 'Список пуст' }}</p>
    </section>

    <section>
      <form v-if="draft" @submit.prevent="submit(false)">
        <h3>{{ original ? 'Редактирование' : 'Новая запись' }}</h3>
        <template v-if="isCase">
          <div class="pair">
            <label>Номер дела<input v-model.number="draft.number" type="number"></label>
            <label>Год<input v-model.number="draft.year" type="number"></label>
          </div>
          <label v-for="(title, field) in titles" :key="field">{{ title }}
            <select v-model="draft[field]">
              <option disabled :value="undefined">Выберите из списка</option>
              <option v-for="r in db[field]" :key="r.id" :value="r.id">{{ label(r) }}</option>
            </select>
          </label>
          <label>Содержание<textarea v-model="draft.content" rows="3"></textarea></label>
        </template>
        <template v-else>
          <label v-if="kind === 'article'">Номер статьи<input v-model="draft.code"></label>
          <label>{{ kind === 'article' ? 'Название' : 'ФИО' }}
            <input v-model="draft.name">
          </label>
        </template>
        <div>
          <button>Сохранить</button>
          <button type="button" @click="draft = null; error = ''">Отмена</button>
        </div>
      </form>
      <template v-else-if="current">
        <h3>{{ isCase ? 'Дело ' + number(current) : label(current) }}</h3>
        <dl v-if="isCase">
          <template v-for="(title, field) in titles" :key="field">
            <dt>{{ title }}</dt>
            <dd>{{ lookup(current, field) }}</dd>
          </template>
          <dt>Содержание</dt><dd>{{ current.content }}</dd>
        </dl>
        <p v-else>Связанные дела<br>{{ related.map(number).join(', ') || 'Нет' }}</p>
        <div>
          <button @click="edit(current)">Изменить</button>
          <button @click="submit(true)">Удалить</button>
        </div>
      </template>
      <p v-else>Нет записи для просмотра</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>
  </div>
</template>
