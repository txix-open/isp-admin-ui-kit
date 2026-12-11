import { test } from '@playwright/test'
import assert from 'node:assert/strict'

import { renderPermissionScreen } from './render-permission-screen.mjs'

const saveEnabled = (html) => /<button>Сохранить<\/button>/.test(html)
const createEnabled = (html) => /<button>Создать<\/button>/.test(html)
const noSave = (html) => assert.doesNotMatch(html, /Сохранить/)
const inputDisabled = (name) =>
  new RegExp(`<input(?=[^>]*name="${name}")(?=[^>]*disabled="")`)

test('profile shows every assigned permission without a catalog request', () => {
  const result = renderPermissionScreen('profile', {
    granted: ['profile_view', 'custom_permission']
  })
  assert.match(result.html, /custom_permission/)
  assert.match(result.html, /profile_view/)
  assert.deepEqual(result.requests, [])
})

test('profile preserves permission search, highlighting and result counts', () => {
  const { html } = renderPermissionScreen('profile', {
    granted: ['profile_view', 'custom_permission'],
    search: 'CUSTOM'
  })
  assert.match(html, /<mark[^>]*>custom<\/mark>_permission/)
  assert.doesNotMatch(html, /<li[^>]*>profile_view/)
  assert.match(html, /1 из 2/)
})

test('profile preserves the empty state', () => {
  const { html } = renderPermissionScreen('profile', {
    granted: ['profile_view'],
    profilePermissions: []
  })
  assert.match(html, /Нет назначенных разрешений/)
})

test('role without write permission renders a read-only form', () => {
  const { html } = renderPermissionScreen('role', { granted: ['role_view'] })
  noSave(html)
  assert.match(html, inputDisabled('name'))
  assert.match(html, inputDisabled('externalGroup'))
  assert.match(html, /type="checkbox" disabled=""/)
})

test('role_update enables editing an existing role', () => {
  const { html } = renderPermissionScreen('role', { granted: ['role_update'] })
  assert.ok(saveEnabled(html))
  assert.doesNotMatch(html, inputDisabled('name'))
})

test('an immutable role stays read-only and locks permission selection', () => {
  const { html } = renderPermissionScreen('role', {
    granted: ['role_update'],
    immutable: true
  })
  noSave(html)
  assert.match(html, inputDisabled('name'))
  assert.match(html, /type="checkbox" disabled=""/)
})

test('confirmation after access is denied shows an error without saving', () => {
  const granted = ['role_update']
  const result = renderPermissionScreen('role', {
    granted,
    openModal: true
  })
  // Право отозвано после открытия подтверждения: запрос не отправляем.
  granted.length = 0
  result.confirm('Причина')
  assert.deepEqual(result.saves, [])
  assert.deepEqual(result.errors, ['Недостаточно прав для сохранения роли'])
})

test('allowed confirmation keeps the change reason in the submitted role', () => {
  const result = renderPermissionScreen('role', {
    granted: ['role_update'],
    openModal: true
  })
  result.confirm('Причина')
  assert.equal(result.saves.length, 1)
  assert.equal(result.saves[0].changeMessage, 'Причина')
  assert.deepEqual(result.errors, [])
})

test('role_view opens the existing role in read-only mode', () => {
  noSave(renderPermissionScreen('page', { granted: ['role_view'] }).html)
})

test('role_view and role_update enable editing an existing role', () => {
  assert.ok(
    saveEnabled(
      renderPermissionScreen('page', { granted: ['role_view', 'role_update'] })
        .html
    )
  )
})

test('direct creation without role_add does not render the form', () => {
  const { html } = renderPermissionScreen('page', {
    id: 'new',
    granted: ['role_view', 'role_update']
  })
  assert.match(html, /ant-result-403/)
  noSave(html)
})

test('role_add enables creation without role_update', () => {
  assert.ok(
    createEnabled(
      renderPermissionScreen('page', {
        id: 'new',
        granted: ['role_view', 'role_add']
      }).html
    )
  )
})
