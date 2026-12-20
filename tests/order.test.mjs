import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { order, money, snapshot, selectItems, stageFromUrl } from '../src/order.ts'

test('the initial view matches the issued invoice in integer kopecks', () => {
  const view = snapshot(stageFromUrl(''))
  assert.equal(view.items.length, 10)
  assert.equal(view.matched.length, 9)
  assert.equal(view.total, 13178600)
  assert.equal(view.hasInvoice, true)
  assert.equal(view.payment, 'Не оплачен')
  assert.equal(view.pending.length, 1)
  assert.equal(view.pending[0].id, 10)
  assert.equal(view.pending[0].quantity, 4)
  assert.equal(view.pending[0].lineTotalKopecks, null)
  for (const item of view.matched) {
    assert.equal(item.unitPriceKopecks * item.quantity, item.lineTotalKopecks)
    assert.ok(item.supplierName && item.clientName && item.shippingEta)
  }
  assert.equal(
    readFileSync(new URL('../public' + order.invoice.url, import.meta.url))
      .subarray(0, 5)
      .toString(),
    '%PDF-',
  )
})

test('received view hides future supplier data without mutating the order', () => {
  const view = snapshot('received')
  assert.equal(view.total, null)
  assert.equal(view.hasInvoice, false)
  assert.equal(view.pending.length, 10)
  assert.ok(
    view.items.every(
      (row) => row.supplierName === null && row.unitPriceKopecks === null && row.shippingEta === null,
    ),
  )
  assert.equal(snapshot('matching').matched.length, 9)
})

test('approval is independent of payment and does not invent an offer', () => {
  for (const stage of ['review', 'done']) {
    const view = snapshot(stage)
    assert.ok(view.closed)
    assert.equal(view.total, order.totalKopecks)
    assert.equal(view.payment, 'Не оплачен')
    assert.equal(view.pending[0].supplierName, null)
  }
  assert.equal(stageFromUrl('?stage=bogus'), 'matching')
  assert.equal(stageFromUrl('?stage=done'), 'done')
})

test('filters and search change the visible rows only', () => {
  const view = snapshot('matching')
  assert.deepEqual(
    selectItems(view, 'matched', '  DeMo-009 ').map((i) => i.id),
    [9],
  )
  assert.deepEqual(
    selectItems(view, 'pending', 'тройник 160').map((i) => i.id),
    [10],
  )
  assert.equal(selectItems(view, 'matched', 'DN160/110').length, 0)
  assert.equal(view.total, 13178600)
  assert.equal(money(203800), '2 038 ₽')
  assert.equal(money(0), '0 ₽')
  assert.equal(money(105), '1,05 ₽')
})
