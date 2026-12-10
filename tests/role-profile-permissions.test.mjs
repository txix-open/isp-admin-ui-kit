import assert from 'node:assert/strict'
import test from 'node:test'

import { renderPermissionScreen } from './render-permission-screen.mjs'

const saveEnabled = (html) => /<button>Сохранить<\/button>/.test(html)
const saveDisabled = (html) =>
  /<button disabled="">Сохранить<\/button>/.test(html)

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
  assert.match(
    renderPermissionScreen('profile', { granted: [] }).html,
    /Нет назначенных разрешений/
  )
})

test('a page-level denial keeps a dirty form disabled even if the profile grants role_update', () => {
  const { html } = renderPermissionScreen('role', {
    granted: ['role_update'],
    canSaveRole: false
  })
  assert.ok(saveDisabled(html))
  assert.match(html, /<input(?=[^>]*name="name")(?=[^>]*disabled="")/)
  assert.match(html, /<input(?=[^>]*name="externalGroup")(?=[^>]*disabled="")/)
  assert.match(html, /type="checkbox" disabled=""/)
})

test('allowing save enables fields and preserves immutable permission sets', () => {
  const { html } = renderPermissionScreen('role', {
    canSaveRole: true,
    immutable: true
  })
  assert.ok(saveEnabled(html))
  assert.match(html, /<input name="name"\/>/)
  assert.match(html, /type="checkbox" disabled=""/)
})

test('confirmation after access is denied shows an error without saving', () => {
  const result = renderPermissionScreen('role', {
    canSaveRole: false,
    openModal: true
  })
  result.confirm('Причина')
  assert.deepEqual(result.saves, [])
  assert.deepEqual(result.errors, ['Недостаточно прав для сохранения роли'])
})

test('allowed confirmation keeps the change reason in the submitted role', () => {
  const result = renderPermissionScreen('role', {
    canSaveRole: true,
    openModal: true
  })
  result.confirm('Причина')
  assert.equal(result.saves.length, 1)
  assert.equal(result.saves[0].changeMessage, 'Причина')
  assert.deepEqual(result.errors, [])
})

test('role_view opens the existing role in read-only mode', () => {
  assert.ok(
    saveDisabled(
      renderPermissionScreen('page', { granted: ['role_view'] }).html
    )
  )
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
  assert.match(html, /Нет данных/)
  assert.doesNotMatch(html, /Сохранить/)
})

test('role_add enables creation without role_update', () => {
  assert.ok(
    saveEnabled(
      renderPermissionScreen('page', {
        id: 'new',
        granted: ['role_view', 'role_add']
      }).html
    )
  )
})
