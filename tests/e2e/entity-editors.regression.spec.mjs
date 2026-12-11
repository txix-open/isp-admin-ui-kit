import { expect, test } from '@playwright/test'

const fixture = new URL('../../build/playwright/layout.html', import.meta.url)
const route = (page) => page.getByTestId('test-route')
const open = async (page, path) => {
  await page.goto(fixture.href)
  await page.evaluate((path) => window.layoutTest.showApp(path), path)
}

for (const width of [1440, 375]) {
  test(`user creation preserves context, retries and replaces the draft URL at ${width}px`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height: width < 768 ? 812 : 1000 })
    await open(page, '/users?search=Александр&status=active')
    await page
      .getByRole('button', { name: 'Новый пользователь', exact: false })
      .click()
    await expect(route(page)).toHaveText('/users/new')
    await expect(page.locator('.ant-drawer')).toHaveCount(0)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый пользователь' })
    ).toBeVisible()
    const firstName = page.locator('input[name="firstName"]')
    await firstName.fill('Анна')
    const cancel = page.getByRole('button', {
      name: width < 768 ? 'Отмена' : 'Вернуться к пользователям',
      exact: true
    })
    await cancel.click()
    await expect(
      page.getByRole('button', { name: 'Выйти без сохранения' })
    ).toBeVisible()
    await page
      .getByRole('button', { name: 'Продолжить редактирование' })
      .click()
    await expect(firstName).toHaveValue('Анна')
    await page.locator('input[name="lastName"]').fill('Иванова')
    await page.locator('input[name="email"]').fill('anna@example.test')
    await page.locator('input[name="password"]').fill('Temporary-123')
    await page.evaluate(() => {
      window.layoutFixtures.mutationResults.createUser = { pending: true }
    })
    const save = page.getByRole('button', {
      name: 'Создать пользователя',
      exact: true
    })
    await expect(save).toBeInViewport()
    await save.click()
    await expect(save).toBeDisabled()
    await expect(firstName).toBeDisabled()
    await expect(cancel).toBeDisabled()
    await page.evaluate(() =>
      window.layoutFixtures.finishMutation({
        error: { status: 500, response: { status: 500 } }
      })
    )
    await expect(save).toBeEnabled()
    await expect(firstName).toHaveValue('Анна')
    await expect(route(page)).toHaveText('/users/new')
    await page.evaluate(() => {
      const user = {
        ...window.layoutFixtures.users[0],
        id: 8,
        firstName: 'Анна',
        lastName: 'Иванова',
        email: 'anna@example.test'
      }
      window.layoutFixtures.users.push(user)
      window.layoutFixtures.mutationResults.createUser = { data: user }
    })
    await save.click()
    await expect(route(page)).toHaveText('/users/8')
    expect(
      await page.evaluate(() =>
        window.layoutFixtures.queryCalls.some(
          (call) => call.service === 'users' && call.args?.query?.id === 8
        )
      )
    ).toBe(true)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Иванова Анна' })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Сохранить изменения', exact: true })
    ).toBeDisabled()
    await page.evaluate(() => window.navigateInFixture(-1))
    await expect(route(page)).toHaveText('/users')
    await expect(route(page)).toHaveAttribute(
      'data-search',
      /search=.*status=active/
    )
  })

  test(`role creation confirms the request, retains failure and replaces the draft URL at ${width}px`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height: width < 768 ? 812 : 1000 })
    await open(page, '/roles?search=Оператор')
    await page.getByRole('button', { name: 'Новая роль', exact: false }).click()
    await expect(route(page)).toHaveText('/roles/new')
    await expect(page.locator('.ant-drawer')).toHaveCount(0)
    const name = page.locator('.roles-content input[name="name"]')
    await name.fill('Оператор поддержки')
    const save = page
      .locator('.roles-content')
      .getByRole('button', { name: 'Создать роль', exact: true })
    await expect(save).toBeInViewport()
    await save.click()
    const confirmation = page.getByRole('dialog', {
      name: 'Подтвердите создание роли'
    })
    await expect(confirmation).toBeVisible()
    expect(
      await page.evaluate(() => window.layoutFixtures.mutationCalls.length)
    ).toBe(0)
    await confirmation
      .getByRole('textbox', { name: 'Причина создания роли' })
      .fill('Для новой команды')
    await page.evaluate(() => {
      window.layoutFixtures.mutationResults.createRole = { pending: true }
    })
    await confirmation
      .getByRole('button', { name: 'Создать роль', exact: true })
      .click()
    await expect(name).toBeDisabled()
    await expect(
      confirmation.getByRole('button', { name: 'Отмена', exact: true })
    ).toBeDisabled()
    await page.evaluate(() =>
      window.layoutFixtures.finishMutation({
        error: { status: 500, response: { status: 500 } }
      })
    )
    await expect(
      confirmation.getByRole('button', { name: 'Создать роль', exact: true })
    ).toBeEnabled()
    await expect(name).toHaveValue('Оператор поддержки')
    await page.evaluate(() => {
      const role = {
        ...window.layoutFixtures.roles[0],
        id: 2,
        name: 'Оператор поддержки'
      }
      window.layoutFixtures.roles.push(role)
      window.layoutFixtures.mutationResults.createRole = { data: role }
    })
    await confirmation
      .getByRole('button', { name: 'Создать роль', exact: true })
      .click()
    await expect(route(page)).toHaveText('/roles/2')
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Оператор поддержки',
        exact: true
      })
    ).toBeVisible()
    await page.evaluate(() => window.navigateInFixture(-1))
    await expect(route(page)).toHaveText('/roles')
    await expect(route(page)).toHaveAttribute('data-search', /search=/)
  })
}

test('starting a new role protects the existing role draft', async ({
  page
}) => {
  await open(page, '/roles/1?search=Оператор')
  const name = page.locator('.roles-content input[name="name"]')
  await name.fill('Несохранённая роль')
  await page.getByRole('button', { name: 'Новая роль', exact: false }).click()
  await expect(
    page.getByRole('button', { name: 'Продолжить редактирование' })
  ).toBeVisible()
  await page.getByRole('button', { name: 'Продолжить редактирование' }).click()
  await expect(route(page)).toHaveText('/roles/1')
  await expect(name).toHaveValue('Несохранённая роль')
  await page.getByRole('button', { name: 'Новая роль', exact: false }).click()
  await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
  await expect(route(page)).toHaveText('/roles/new')
  await expect(page.locator('.roles-content input[name="name"]')).toHaveValue(
    ''
  )
})

test('legacy creation links retain list filters and creation requires view and add permissions', async ({
  page
}) => {
  await open(page, '/users?create=user&search=Анна')
  await expect(route(page)).toHaveText('/users/new')
  await expect(route(page)).toHaveAttribute('data-search', /search=/)
  await expect(route(page)).not.toHaveAttribute('data-search', /create=/)
  await open(page, '/roles/1?create=role&search=Оператор')
  await expect(route(page)).toHaveText('/roles/new')
  await expect(route(page)).not.toHaveAttribute('data-search', /create=/)
  await page.evaluate(() => {
    window.layoutFixtures.grantedPermissions = ['role_view', 'role_add']
    window.layoutTest.showApp('/roles/new')
  })
  await expect(
    page.getByRole('heading', { level: 1, name: 'Новая роль' })
  ).toBeVisible()
  await expect(page.locator('.roles-content input[name="name"]')).toBeEnabled()
  // Без role_add форма создания не открывается, даже при role_view.
  await page.evaluate(() => {
    window.layoutFixtures.grantedPermissions = ['role_view']
    window.layoutTest.showApp('/roles/new')
  })
  await expect(page.locator('.roles-content')).toHaveCount(0)
  await expect(page.locator('.ant-result-403')).toBeVisible()
  await expect(page.getByText('Нет доступа к созданию роли')).toBeVisible()
})

test('view-only access keeps the role form read-only', async ({ page }) => {
  await open(page, '/roles')
  await page.evaluate(() => {
    window.layoutFixtures.grantedPermissions = ['role_view']
    window.layoutTest.showApp('/roles/1')
  })
  const name = page.locator('.roles-content input[name="name"]')
  await expect(name).toBeVisible()
  await expect(name).toBeDisabled()
  await expect(
    page.locator('.roles-content input[name="externalGroup"]')
  ).toBeDisabled()
  await expect(
    page.locator('.roles-content__permissions input[type="checkbox"]').first()
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Сохранить изменения', exact: true })
  ).toHaveCount(0)
})

test('losing the update permission blocks saving after confirmation opens', async ({
  page
}) => {
  await open(page, '/roles')
  await page.evaluate(() => {
    window.layoutFixtures.grantedPermissions = ['role_view', 'role_update']
    window.layoutTest.showApp('/roles/1')
  })
  await page.locator('.roles-content input[name="name"]').fill('Новое имя')
  await page.getByTestId('roles-content__header__save-button').click()
  const confirmation = page.getByRole('dialog', {
    name: 'Подтвердите изменение роли'
  })
  await expect(confirmation).toBeVisible()
  // Право отозвано, пока подтверждение открыто.
  await page.evaluate(() => {
    window.layoutFixtures.grantedPermissions = ['role_view']
  })
  await confirmation
    .getByRole('textbox', { name: 'Причина изменений' })
    .fill('Проверка потери права')
  await confirmation
    .getByRole('button', { name: 'Сохранить изменения', exact: true })
    .click()
  await expect(
    page.getByText('Недостаточно прав для сохранения роли')
  ).toBeVisible()
  await expect(confirmation).toBeHidden()
  expect(
    await page.evaluate(() =>
      window.layoutFixtures.mutationCalls.some(
        (call) => call.name === 'updateRole'
      )
    )
  ).toBe(false)
})

test('the full-page variable editor shares the mobile action bar', async ({
  page
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open(page, '/variables/APP_TIMEOUT?name=APP')
  const save = page.getByRole('button', {
    name: 'Сохранить изменения',
    exact: true
  })
  await expect(save).toBeInViewport()
  await expect(save).toBeDisabled()
  await page.getByRole('textbox', { name: 'Значение', exact: true }).fill('55')
  await expect(save).toBeEnabled()
  await page.getByRole('button', { name: 'Отмена', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Выйти без сохранения' })
  ).toBeVisible()
  await page.getByRole('button', { name: 'Продолжить редактирование' }).click()
  await expect(
    page.getByRole('textbox', { name: 'Значение', exact: true })
  ).toHaveValue('55')
  await page.evaluate(() => {
    window.layoutFixtures.mutationResults.updateVariable = { data: {} }
  })
  await save.click()
  await expect(route(page)).toHaveText('/variables')
  await expect(route(page)).toHaveAttribute('data-search', '?name=APP')
})
