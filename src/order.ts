import data from './order.json' with { type: 'json' }

export const order = data
export type Item = (typeof data.items)[number]
export const stages = [
  { id: 'received', name: 'Принята', hint: 'Заявка у поставщика' },
  { id: 'matching', name: 'Подбор товаров', hint: '9 из 10 позиций подобраны' },
  { id: 'review', name: 'Согласование', hint: 'Нужно проверить предложение' },
  { id: 'done', name: 'Завершена', hint: 'Состав согласован' },
] as const
export type Stage = (typeof stages)[number]['id']
export type Filter = 'all' | 'matched' | 'pending'

export function stageFromUrl(query: string): Stage {
  const value = new URLSearchParams(query).get('stage')
  return stages.find((s) => s.id === value)?.id ?? 'matching'
}

// Only the matching stage is supplied by the fixture. The remaining stages
// simulate before/after without inventing a tenth offer or changing the PDF.
export function snapshot(stage: Stage) {
  const items =
    stage === 'received'
      ? data.items.map((item) => ({
          ...item,
          supplierName: null,
          supplierSku: null,
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: 'pending',
        }))
      : data.items
  const matched = items.filter((item) => item.status === 'matched')
  const pending = items.filter((item) => item.status !== 'matched')
  const total = matched.reduce((sum, item) => {
    if (
      item.unitPriceKopecks == null ||
      item.unitPriceKopecks * item.quantity !== item.lineTotalKopecks
    )
      throw new Error('Invalid item total')
    return sum + item.lineTotalKopecks
  }, 0)
  const closed = stage === 'review' || stage === 'done'
  return {
    items,
    matched,
    pending,
    closed,
    total: matched.length ? total : null,
    hasInvoice: matched.length === data.processedCount && total === data.totalKopecks,
    pendingLabel: closed ? 'Без предложения' : 'В подборе',
    payment:
      stage === 'received'
        ? 'Не выставлен'
        : data.paymentStatus === 'unpaid'
          ? 'Не оплачен'
          : 'Оплачен',
  }
}
export type Snapshot = ReturnType<typeof snapshot>

export function selectItems(state: Snapshot, filter: Filter, query: string) {
  const rows = filter === 'all' ? state.items : state[filter]
  const words = query.toLowerCase().trim().split(/\s+/)
  return rows.filter((item) => {
    const index = [item.clientName, item.supplierName, item.supplierSku, item.id]
      .join(' ')
      .toLowerCase()
    return words.every((word) => index.includes(word))
  })
}
export function money(value: number) {
  return (
    (value / 100)
      .toLocaleString('ru-RU', {
        minimumFractionDigits: value % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      })
      .replace(/^(\d)(\d{3})$/, '$1 $2') + ' ₽'
  )
}
