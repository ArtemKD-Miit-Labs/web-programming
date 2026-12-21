import seed from '../../seed.json'

const key = 'kozlov:archive'
export const books = {
  convict: 'Осуждённые', investigator: 'Следователи', article: 'Статьи'
}
const groups = Object.keys(books)
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

function check(ok, field, message) {
  if (!ok) throw Object.assign(new Error(message), { field })
}

export function normalize(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase().replaceAll('ё', 'е')
}

function required(row, field, title, limit) {
  const value = row[field]
  check(typeof value === 'string' && value.trim() && value.length <= limit,
    field, 'Заполните поле «' + title + '» (до ' + limit + ' символов).')
  row[field] = value.trim()
}

function validate(db) {
  check(db?.version === 2, 'version', 'Неизвестная версия архива.')
  const ids = new Set()
  for (const kind of [...groups, 'cases']) {
    const keys = new Set()
    check(Array.isArray(db[kind]), kind, 'Нет списка ' + kind + '.')
    for (const row of db[kind]) {
      check(typeof row?.id === 'string' && uuid.test(row.id) && !ids.has(row.id),
        'id', 'Отсутствует, неверен или повторяется UUID.')
      ids.add(row.id)
      if (kind === 'cases') {
        const { number, year } = row
        check(Number.isInteger(number) && number > 0 && number <= 999999,
          'number', 'Номер дела должен быть целым числом от 1 до 999999.')
        check(Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear(),
          'year', 'Укажите год с 1900 по текущий.')
        for (const field of groups) {
          check(db[field].some(item => item.id === row[field]), field,
            'Выберите запись из списка «' + books[field] + '».')
        }
        required(row, 'content', 'Содержание', 3000)
        const label = number + '/' + year
        check(!keys.has(label), 'number', 'Дело № ' + label + ' уже есть.')
        keys.add(label)
      } else {
        const article = kind === 'article'
        required(row, 'name', article ? 'Название' : 'ФИО', 150)
        if (article) {
          required(row, 'code', 'Номер статьи', 12)
          check(/^[1-9]\d*(\.\d+)*$/.test(row.code), 'code', 'Проверьте номер статьи.')
        }
        const label = article ? row.code : normalize(row.name)
        check(!keys.has(label), article ? 'code' : 'name', 'Запись уже есть.')
        keys.add(label)
      }
    }
  }
  return db
}

function decode(raw) {
  let db
  try { db = JSON.parse(raw) }
  catch { check(false, 'file', 'Повреждён JSON. Загрузите исправную копию.') }
  if (db?.version === 1 && Array.isArray(db.cases)) {
    for (const row of db.cases) {
      if (typeof row?.year === 'string') row.year = Number(row.year)
    }
    db.version = 2
  }
  return validate(db)
}

function access(write) {
  try {
    if (write === undefined) return localStorage.getItem(key)
    localStorage.setItem(key, write)
  } catch (error) {
    check(false, 'storage', error.name === 'QuotaExceededError'
      ? 'Хранилище заполнено. Освободите место и повторите.'
      : 'Нет доступа к localStorage. Проверьте настройки браузера.')
  }
}

function commit(db) {
  access(JSON.stringify(validate(db)))
  return db
}

export async function load() {
  const raw = access()
  if (raw === null) return reset()
  const db = decode(raw)
  if (JSON.stringify(db) !== raw) commit(db)
  return db
}

export async function change(kind, draft, original, remove = false) {
  const db = decode(access())
  const rows = db[kind]
  if (!original) {
    rows.push({ ...draft, id: crypto.randomUUID() })
  } else {
    const i = rows.findIndex(item => item.id === original.id)
    check(JSON.stringify(rows[i]) === JSON.stringify(original), 'id',
      'Запись изменилась в другой вкладке. Отмените ввод и откройте её заново.')
    if (remove) {
      const count = db.cases.filter(item => item[kind] === original.id).length
      check(!count, 'id', 'Удаление запрещено. Связанных дел — ' + count + '.')
      rows.splice(i, 1)
    } else rows[i] = { ...draft, id: original.id }
  }
  return commit(db)
}

export async function exportAll() {
  return JSON.stringify(await load(), null, 2)
}

export async function importAll(raw) {
  return commit(decode(raw))
}

export async function reset() {
  return commit(structuredClone(seed))
}

export function subscribe(refresh) {
  function sync(event) {
    if (event.key === key || event.key === null) refresh()
  }
  window.addEventListener('storage', sync)
  return () => window.removeEventListener('storage', sync)
}
