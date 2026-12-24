<script setup>
import { computed, ref } from 'vue'
import { normalize } from '../storage'
import Records from './Records.vue'

const props = defineProps({ db: Object })
const emit = defineEmits(['update'])
const query = ref({})

const rows = computed(() => {
  const q = query.value
  const name = normalize(q.name || '')
  const text = normalize(q.content || '')
  const people = props.db.convict.filter(p => normalize(p.name).includes(name))
  return props.db.cases.filter(c =>
    people.some(p => p.id === c.convict) &&
    (!q.investigator || q.investigator === c.investigator) &&
    (!q.article || q.article === c.article) &&
    (!q.year || c.year === q.year) && normalize(c.content).includes(text)
  ).sort((a, b) => b.year - a.year || b.number - a.number)
})

const years = computed(() =>
  [...new Set(props.db.cases.map(item => item.year))].sort((a, b) => b - a)
)
</script>

<template>
  <Records kind="cases" :db="db" :rows="rows" @update="emit('update', $event)"
    @saved="query = {}">
    <section class="filters" aria-label="Поиск дел">
      <label>Осуждённый
        <input v-model="query.name" type="search" placeholder="ФИО или часть имени">
      </label>
      <label>Следователь
        <select v-model="query.investigator">
          <option :value="undefined">Все следователи</option>
          <option v-for="i in db.investigator" :key="i.id" :value="i.id">
            {{ i.name }}
          </option>
        </select>
      </label>
      <label>Статья
        <select v-model="query.article">
          <option :value="undefined">Все статьи</option>
          <option v-for="a in db.article" :key="a.id" :value="a.id">
            {{ a.code }} · {{ a.name }}
          </option>
        </select>
      </label>
      <label>Содержание
        <input v-model="query.content" type="search" placeholder="Слово или фраза">
      </label>
      <label>Год
        <select v-model="query.year">
          <option :value="undefined">Все годы</option>
          <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
        </select>
      </label>
      <button @click="query = {}">Сбросить</button>
    </section>
  </Records>
</template>
