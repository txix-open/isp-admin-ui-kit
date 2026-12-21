import { expect, test } from '@playwright/test'

const fixture = new URL('../../build/playwright/layout.html', import.meta.url)
const open = async (page, path, setup) => {
  await page.goto(fixture.href)
  if (setup) await page.evaluate(setup)
  await page.evaluate((path) => window.layoutTest.showApp(path), path)
}

for (const path of ['/users/new', '/users/7']) {
  test(`Email validation stays next to the field and prevents requests in ${path}`, async ({
    page
  }) => {
    await open(page, path)
    if (path.endsWith('/new')) {
      await page.locator('input[name="firstName"]').fill('Анна')
      await page.locator('input[name="lastName"]').fill('Иванова')
      await page.locator('input[name="password"]').fill('Temporary-123')
    }
    const email = page.getByRole('textbox', { name: 'Email', exact: true })
    await expect(email).toHaveAttribute('type', 'email')
    await email.fill('не-почта')
    await page
      .getByRole('button', {
        name: path.endsWith('/new')
          ? 'Создать пользователя'
          : 'Сохранить изменения',
        exact: true
      })
      .click()
    await expect(
      page.getByText('Введите Email в формате name@example.com', {
        exact: true
      })
    ).toBeVisible()
    await expect(email).toBeFocused()
    expect(
      await page.evaluate(() => window.layoutFixtures.mutationCalls)
    ).toEqual([])
    await email.fill('anna@example.test')
    await expect(
      page.getByText('Введите Email в формате name@example.com', {
        exact: true
      })
    ).toBeHidden()
    await page.evaluate(() => {
      window.layoutFixtures.mutationResults.createUser = { pending: true }
      window.layoutFixtures.mutationResults.updateUser = { pending: true }
    })
    await email.press('Enter')
    await expect
      .poll(() =>
        page.evaluate(() => window.layoutFixtures.mutationCalls.length)
      )
      .toBe(1)
    await page.evaluate(() =>
      window.layoutFixtures.finishMutation({ error: { status: 500 } })
    )
    await expect(email).toHaveValue('anna@example.test')
  })
}

test('removing server filter chips with the keyboard keeps focus in the controls', async ({
  page
}) => {
  const filters = encodeURIComponent(
    JSON.stringify({ message: 'Тест', userId: [999] })
  )
  await open(page, `/security_logs?tableFilters=${filters}`)
  const message = page.getByRole('button', {
    name: 'Удалить фильтр «Действие»',
    exact: true
  })
  const user = page.getByRole('button', {
    name: 'Удалить фильтр «Пользователь»',
    exact: true
  })
  await message.focus()
  await page.keyboard.press('Enter')
  await expect(user).toBeFocused()
  await page.keyboard.press('Enter')
  const userFilter = page.locator(
    '[data-table-field="userId"] .ant-table-filter-trigger'
  )
  await expect(userFilter).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('form', { name: 'Фильтр: Пользователь' })
  ).toBeVisible()
})

test('removing a hidden-column filter returns focus to the mobile table switch', async ({
  page
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const filters = encodeURIComponent(JSON.stringify({ userId: [999] }))
  await open(page, `/security_logs?tableFilters=${filters}`)
  const chip = page.getByRole('button', {
    name: 'Удалить фильтр «Пользователь»',
    exact: true
  })
  await chip.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('button', { name: 'Полная таблица', exact: true })
  ).toBeFocused()
})

for (const width of [1440, 375]) {
  test(`variable dialog restores focus after cancellation, Escape and discard at ${width}px`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1000 })
    await open(page, '/variables?name=APP')
    const create = page.getByTestId('variables-page__header__addButton')
    for (const action of ['cancel', 'escape', 'discard']) {
      await create.click()
      const dialog = page.getByRole('dialog', { name: 'Новая переменная' })
      await expect(dialog).toBeVisible()
      if (action === 'discard')
        await dialog.locator('input[name="name"]').fill('NEW_VARIABLE')
      if (action === 'escape') await page.keyboard.press('Escape')
      else
        await dialog
          .getByRole('button', { name: 'Отмена', exact: true })
          .click()
      if (action === 'discard') {
        await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
        await expect(
          page.getByRole('dialog', { name: 'Есть несохранённые изменения' })
        ).toBeHidden()
      }
      await expect(dialog).toBeHidden()
      await expect(create).toBeFocused()
      await expect(page.getByTestId('test-route')).toHaveAttribute(
        'data-search',
        '?name=APP'
      )
    }
    await create.click()
    const dialog = page.getByRole('dialog', { name: 'Новая переменная' })
    await dialog.locator('input[name="name"]').fill('NEW_VARIABLE')
    await dialog
      .getByRole('textbox', { name: 'Значение', exact: true })
      .fill('55')
    await page.evaluate(() => {
      window.layoutFixtures.mutationResults.createVariable = { data: {} }
    })
    await dialog
      .getByRole('button', { name: 'Создать переменную', exact: true })
      .click()
    await expect(dialog).toBeHidden()
    await expect(create).toBeFocused()
  })
}

test('mobile configuration section tabs keep whole labels and keyboard navigation', async ({
  page
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open(page, '/1/configEditor/7', () => {
    window.layoutFixtures.configurationSchema = {
      type: 'object',
      properties: {
        name: { type: 'string', title: 'Название сервиса' },
        connection: {
          type: 'object',
          title: 'Подключение к базе данных',
          properties: { host: { type: 'string', title: 'Адрес сервера' } }
        },
        workers: {
          type: 'object',
          title: 'Обработчики входящих заявок из внешних систем',
          properties: {
            count: { type: 'integer', title: 'Число обработчиков' }
          }
        }
      }
    }
  })
  await page.getByText('Форма', { exact: true }).click()
  const tabs = page.locator('.config-form__tabs')
  await expect(
    tabs.getByRole('tab', { name: 'Основные', exact: true })
  ).toBeVisible()
  for (const label of await tabs
    .locator('.config-form__nav-label > span')
    .all()) {
    await expect(label).toHaveCSS('white-space', 'nowrap')
    await expect(label).toHaveAttribute('title', /.+/)
  }
  expect(await page.evaluate(() => window.layoutTest.check().passed)).toBe(true)
  await tabs.getByRole('tab', { name: 'Основные', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('textbox', { name: 'Адрес сервера', exact: true })
  ).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('spinbutton', { name: 'Число обработчиков', exact: true })
  ).toBeVisible()
  expect(await page.evaluate(() => window.layoutTest.check().passed)).toBe(true)
})

for (const width of [768, 1023]) {
  test(`tablet modules give details the full workspace and preserve list filters at ${width}px`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height: 1000 })
    await open(page, '/modules/1/configurations?search=Тестовый&sort=name')
    const details = page.locator('.modules-page__detail-panel')
    const list = page.locator('.modules-page > .column')
    await expect(details).toBeVisible()
    await expect(list).toBeHidden()
    const workspace = await page.locator('.modules-page').boundingBox()
    expect((await details.boundingBox()).width).toBeGreaterThanOrEqual(
      workspace.width - 2
    )
    await page
      .getByRole('button', { name: 'К списку модулей', exact: true })
      .click()
    await expect(list).toBeVisible()
    await expect(details).toBeHidden()
    await expect(page.getByTestId('test-route')).toHaveAttribute(
      'data-search',
      /sort=name/
    )
    await page
      .locator('.modules-page > .column .column__items__item')
      .first()
      .click()
    await expect(details).toBeVisible()
    expect(await page.evaluate(() => window.layoutTest.check().passed)).toBe(
      true
    )
  })
}

test('clearing sort and resetting all filters leave usable keyboard targets', async ({
  page
}) => {
  const sort = encodeURIComponent(
    JSON.stringify({ field: 'createdAt', type: 'asc' })
  )
  await open(page, `/security_logs?tableSort=${sort}`)
  await page
    .getByRole('button', { name: 'Сбросить сортировку', exact: true })
    .focus()
  await page.keyboard.press('Enter')
  await expect(
    page.locator('[data-table-field="createdAt"] .ant-table-column-sorters')
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('button', { name: 'Сбросить сортировку', exact: true })
  ).toBeVisible()
  await page.getByRole('button', { name: 'Сбросить всё', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(
    page.locator('[data-table-field="userId"] .ant-table-filter-trigger')
  ).toBeFocused()
})

test('tablet users keep the role visible and full view restores Email with actions pinned', async ({
  page
}) => {
  await page.setViewportSize({ width: 768, height: 900 })
  await open(page, '/users')
  await expect(page.getByRole('columnheader', { name: /Роль/ })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: /Email/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Полная таблица' }).click()
  await expect(page.getByRole('columnheader', { name: /Email/ })).toBeVisible()
  await expect(
    page.getByRole('button', { name: /Редактировать пользователя:/ }).first()
  ).toBeInViewport()
})

test('security log details expand and collapse with the keyboard', async ({
  page
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open(page, '/security_logs')
  const message = page.locator('.security-log-page__message').first()
  await message.getByText('Показать полностью').press('Enter')
  await message.getByText('Свернуть').press('Enter')
  await expect(message.getByText('Показать полностью')).toBeVisible()
})
