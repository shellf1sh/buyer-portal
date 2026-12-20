import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('tbody tr')).toHaveCount(10)
})

test('payer, search, partial quote, preview and original file', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name })
  await expect(page.locator('.amount')).toHaveText('131 786 ₽')
  await expect(page.locator('.pay')).toHaveText('Не оплачен')
  await button('Реквизиты плательщика').click()
  await expect(page.getByRole('dialog')).toContainText('buyer@example.com')
  await page.keyboard.press('Escape')
  const search = page.getByRole('textbox')
  await search.fill('DEMO-009')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.locator('.sum')).toHaveText('Сумма17 242 ₽')
  await search.fill('отсутствующий товар')
  await expect(page.locator('.empty')).toBeVisible()
  await button('Показать все позиции').click()
  await button('Подобраны').click()
  await expect(page.locator('tbody tr')).toHaveCount(9)
  await button('Тройник DN160').click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.locator('.pending')).toContainText('Ожидает подбора')
  await expect(page.locator('.sum')).not.toContainText('₽')
  await expect(page.locator('.total')).toContainText('131 786 ₽')
  await button('Посмотреть счёт').click()
  await expect(page.locator('dialog img')).toHaveJSProperty('complete', true)
  await expect
    .poll(() => page.locator('dialog img').evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(500)
  await button('Закрыть').click()
  const file = page.waitForEvent('download')
  await page.getByRole('link', { name: /Скачать счёт/ }).click()
  const saved = await file
  expect(saved.suggestedFilename()).toBe('invoice-demo.pdf')
  expect(
    readFileSync(await saved.path()).equals(readFileSync('public/materials/invoice-demo.pdf')),
  ).toBe(true)
})

test('demo stages, agreement without payment and reset', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name })
  await button('Демо').click()
  await button('Принята').click()
  await expect(page.locator('.amount')).toHaveCount(0)
  await expect(page.locator('a[download]')).toHaveCount(0)
  await expect(page.locator('.pending')).toHaveCount(10)
  await button('Демо').click()
  await button('Согласование').click()
  await button('Согласовать состав').click()
  await button('Подтвердить в демо').click()
  await expect(page.locator('.intro')).toContainText('Состав согласован')
  await page.reload()
  await expect(page.locator('.pay')).toHaveText('Не оплачен')
  await expect(page.locator('.steps [aria-current]')).toContainText('Завершена')
  await button('Демо').click()
  await button('Подбор товаров').click()
  await expect(page.locator('.pending')).toHaveCount(1)
})

test('content fits between 320px and 1440px', async ({ page }, info) => {
  if (info.project.name === 'mobile') {
    await page.goto('./?stage=review')
    await expect(page.locator('.intro')).toContainText('Проверьте предложение')
  }
  await page.evaluate(() => document.fonts.ready)
  for (const width of [
    320, 360, 375, 381, 390, 430, 540, 580, 600, 768, 820, 821, 900, 980, 991, 1024, 1181, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 })
    const leaks = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'body, .tools, .filters, .card, td, .intro, .title, .steps li, .bar .wrap',
        ),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className || el.tagName),
    )
    expect.soft(leaks, 'overflow at ' + width).toEqual([])
  }
})
