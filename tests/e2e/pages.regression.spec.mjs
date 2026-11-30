import { expect, test } from '@playwright/test'
import assert from 'node:assert/strict'

const fixture = new URL('../../build/playwright/layout.html', import.meta.url)

test('pages', async ({ page }) => {
  test.setTimeout(90_000)
  const evaluate = (expression) => page.evaluate(expression)

  const waitFor = async (code) => {
    await expect.poll(() => evaluate(code), { timeout: 5000 }).toBeTruthy()
  }
  async function show(path, width = 2560, dark = false) {
    await page.setViewportSize({
      width: width,
      height: width < 768 ? 812 : 1440
    })
    await evaluate(`window.layoutTest.show(${JSON.stringify(path)}, ${dark})`)
    await waitFor(
      `document.querySelector('[data-testid="test-route"]').textContent === ${JSON.stringify(path.split('?')[0])}`
    )
  }

  const check = (name, verify) => test.step(name, verify)
  const route = `document.querySelector('[data-testid="test-route"]').textContent`

  await page.goto(fixture.href)

  for (const width of [2560, 375]) {
    for (const path of [
      '/sessions',
      '/security_logs',
      '/roles/new',
      '/roles/1',
      '/users',
      '/users/new',
      '/variables/APP_TIMEOUT'
    ]) {
      await check(`${path} at ${width}px`, async () => {
        await show(path, width)
        assert.equal(await evaluate('window.layoutTest.check().passed'), true)
        assert.equal(
          await evaluate(`document.querySelectorAll('h1').length`),
          1
        )
      })
    }
  }
  await check(
    'new role opens a separate page, retains filters and protects its draft',
    async () => {
      await show('/roles/1?search=Оператор')
      await page
        .getByRole('button', { name: 'Новая роль', exact: false })
        .click()
      await expect(page.getByTestId('test-route')).toHaveText('/roles/new')
      await expect(
        page.getByRole('heading', { level: 1, name: 'Новая роль' })
      ).toBeVisible()
      await expect(page.locator('.ant-drawer')).toHaveCount(0)
      await expect(page.locator('.roles-page .column')).toHaveCount(0)
      await expect(
        page.locator('.roles-content input[name="name"]')
      ).toHaveValue('')
      await page
        .locator('.roles-content input[name="name"]')
        .fill('Новая тестовая роль')
      await page
        .getByRole('button', { name: 'Создать роль', exact: true })
        .click()
      await expect(
        page.getByRole('dialog', { name: 'Подтвердите создание роли' })
      ).toBeVisible()
      expect(await evaluate('window.layoutFixtures.mutationCalls.length')).toBe(
        0
      )
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Отмена', exact: true })
        .click()
      await page
        .getByRole('button', { name: 'К списку ролей', exact: true })
        .click()
      await expect(
        page.getByRole('button', { name: 'Выйти без сохранения' })
      ).toBeVisible()
      await page
        .getByRole('button', { name: 'Продолжить редактирование' })
        .click()
      await expect(page.locator('input[name="name"]')).toHaveValue(
        'Новая тестовая роль'
      )
      await page
        .getByRole('button', { name: 'К списку ролей', exact: true })
        .click()
      await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
      await expect(page.getByTestId('test-route')).toHaveText('/roles')
      await expect(page.getByTestId('test-route')).toHaveAttribute(
        'data-search',
        '?search=%D0%9E%D0%BF%D0%B5%D1%80%D0%B0%D1%82%D0%BE%D1%80'
      )
    }
  )

  await check(
    'browser back leaves the empty creation page for the viewed role',
    async () => {
      await show('/roles/1?search=Оператор')
      await page
        .getByRole('button', { name: 'Новая роль', exact: false })
        .click()
      await expect(page.getByTestId('test-route')).toHaveText('/roles/new')
      await evaluate('window.navigateInFixture(-1)')
      await expect(page.getByTestId('test-route')).toHaveText('/roles/1')
    }
  )

  for (const width of [2560, 375])
    await check(`direct creation page at ${width}px`, async () => {
      await show('/roles/new', width)
      await expect(
        page.getByRole('heading', { level: 1, name: 'Новая роль' })
      ).toBeVisible()
      expect(await evaluate('window.layoutTest.check().passed')).toBe(true)
      const save = page.getByRole('button', {
        name: 'Создать роль',
        exact: true
      })
      await expect(save).toBeDisabled()
      await expect(save).toBeInViewport()
      await page
        .getByRole('button', { name: 'К списку ролей', exact: true })
        .click()
      await expect(page.getByTestId('test-route')).toHaveText('/roles')
    })

  await check(
    'creation uses add permission while the viewed role remains read-only',
    async () => {
      await evaluate(
        `window.layoutFixtures.grantedPermissions=['role_view','role_add']`
      )
      await show('/roles/1')
      await expect(
        page.locator('.roles-content input[name="name"]')
      ).toBeDisabled()
      await page
        .getByRole('button', { name: 'Новая роль', exact: false })
        .click()
      await expect(
        page.locator('.roles-content input[name="name"]')
      ).toBeEnabled()
      await page
        .locator('.roles-content input[name="name"]')
        .fill('Роль оператора')
      await expect(
        page.getByRole('button', { name: 'Создать роль', exact: true })
      ).toBeEnabled()
      await page
        .getByRole('button', { name: 'К списку ролей', exact: true })
        .click()
      await page.getByRole('button', { name: 'Выйти без сохранения' }).click()
      await evaluate('delete window.layoutFixtures.grantedPermissions')
    }
  )

  for (const [path, service] of [
    ['/sessions', 'sessions'],
    ['/security_logs', 'logs']
  ]) {
    await check(
      `${service}: URL pagination and unknown user fallback`,
      async () => {
        await show(`${path}?page=2`)
        assert.equal(
          await evaluate(
            `window.layoutFixtures.queryCalls.filter(call => call.service === '${service}').at(-1).args.offset`
          ),
          10
        )
        assert.equal(
          await evaluate(
            `document.body.textContent.includes('Пользователь #999')`
          ),
          true
        )
        await page.locator('.ant-pagination-next button').click()
        await waitFor(
          `window.layoutFixtures.queryCalls.filter(call => call.service === '${service}').at(-1).args.offset === 20`
        )
      }
    )
    await check(
      `${service}: error and retry replace endless loading`,
      async () => {
        await evaluate(
          `window.layoutFixtures.queryStates.${service}={currentData:undefined,data:undefined,isError:true}`
        )
        await show(path)
        assert.equal(
          await evaluate(`!!document.querySelector('.ant-alert-error')`),
          true
        )
        await page.locator('button:has-text("Повторить")').click()
        assert.equal(await evaluate('window.layoutFixtures.retried'), service)
        await evaluate(`window.layoutFixtures.queryStates.${service}={}`)
      }
    )
    await check(`${service}: denied access skips the list query`, async () => {
      await evaluate('window.layoutFixtures.grantedPermissions=[]')
      await show(path)
      await expect(page.locator('.ant-result-403')).toBeVisible()
      assert.equal(
        await evaluate(
          `window.layoutFixtures.queryCalls.filter(call => call.service === '${service}').at(-1).skip`
        ),
        true
      )
      await evaluate('delete window.layoutFixtures.grantedPermissions')
    })
  }

  await check('dark theme uses the same layout', async () => {
    await show('/security_logs', 1440, true)
    assert.equal(await evaluate('window.layoutTest.check().passed'), true)
  })
})
