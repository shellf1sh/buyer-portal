import { useState } from 'react'
import { ArrowRight, Clock3, Search, Truck, X } from 'lucide-react'
import { money, selectItems, type Filter, type Item, type Snapshot } from './order'

// Small schematic product illustrations, not supplier photographs.
function Fitting({ id }: { id: number }) {
  const shape = [
    '',
    'M12 32H54',
    'M17 32H48',
    'M15 42H26Q31 42 36 37L49 24',
    'M13 44H32Q41 44 41 35V16',
    'M10 32H54M26 32L43 14',
    'M18 32H46',
    'M24 32H40',
    'M9 32H55',
    'M10 32H54',
  ][id]
  const wide = [7, 8].includes(id)
  const size = wide ? 23 : 17
  const grad = 'plastic' + id
  const shift = id === 7 ? 27 : id === 6 ? 21 : id === 2 ? 18 : id === 3 ? 17 : 12
  const y = id === 3 ? 42 : id === 4 ? 44 : 32
  return (
    <svg className="thumb" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#c95527" />
          <stop offset=".23" stopColor="#ffad6e" />
          <stop offset=".42" stopColor="#fa8a46" />
          <stop offset=".85" stopColor="#cc511c" />
          <stop offset="1" stopColor="#973f1a" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="50" rx="20" ry="3" fill="#c6ced8" opacity=".42" />
      <g transform={id === 4 || id === 3 ? 'rotate(-10 32 32)' : 'rotate(-32 32 32)'}>
        <path d={shape} fill="none" stroke="#aa4920" strokeWidth={size + 1} />
        <path d={shape} stroke={'url(#' + grad + ')'} strokeWidth={size} fill="none" />
        {![3, 4, 5].includes(id) && (
          <rect
            x={shift}
            y={32 - size / 2}
            width={(id === 2 ? 48 : id === 6 ? 46 : id === 7 ? 40 : 54) - shift}
            height={size}
            fill={'url(#' + grad + ')'}
          />
        )}
        {id === 9 && (
          <rect x="22" y="13" width="21" height="31" rx="4" fill="#dd6728" stroke="#ae4b22" />
        )}
        <rect
          x={shift - 3}
          y={y - size / 2 - 2}
          width="10"
          height={size + 4}
          rx="2"
          fill={'url(#' + grad + ')'}
          stroke="#be5421"
        />
        <ellipse
          cx={shift - 2}
          cy={y}
          rx="5"
          ry={size / 2 + 1}
          fill="#81371d"
          stroke="#ff9d59"
          strokeWidth="2"
        />
      </g>
    </svg>
  )
}

function Row({ item, closed }: { item: Item; closed: boolean }) {
  const matched = item.status === 'matched'
  const eta = item.shippingEta?.replace(' после оплаты', '').replace('-', '–')
  return (
    <tr className={matched ? '' : 'pending'}>
      <td className="ordinal">{item.id}</td>
      <td className="request">
        <small>В заявке</small>
        {item.clientName}
      </td>
      <td className="arrow">
        <ArrowRight size={16} />
      </td>
      <td className="offer">
        <small>Предложение поставщика</small>
        {matched ? (
          <div className="product">
            <Fitting id={item.id} />
            <div>
              {item.supplierName}
              <span className="sku">{item.supplierSku}</span>
            </div>
          </div>
        ) : (
          <div className="waiting">
            <strong>
              <Clock3 size={15} />
              {closed ? 'Не удалось подобрать' : 'Ожидает подбора'}
            </strong>
            <span>В счёт не входит</span>
          </div>
        )}
      </td>
      <td className="qty">
        <small>Кол-во</small>
        {item.quantity} {item.unit}
      </td>
      <td className="num">
        <small>Цена за ед.</small>
        {item.unitPriceKopecks === null ? '—' : money(item.unitPriceKopecks)}
      </td>
      <td className="num sum">
        <small>Сумма</small>
        {item.lineTotalKopecks === null ? '—' : money(item.lineTotalKopecks)}
      </td>
      <td className="shipping">
        <small>Отгрузка после оплаты</small>
        {eta ?? (closed ? '—' : 'Уточняем')}
      </td>
    </tr>
  )
}

export default function Products({
  state,
  filter,
  changeFilter,
}: {
  state: Snapshot
  filter: Filter
  changeFilter: (filter: Filter) => void
}) {
  const [query, setQuery] = useState('')
  const rows = selectItems(state, filter, query)
  const filters = [
    ['all', 'Все', state.items.length],
    ['matched', 'Подобраны', state.matched.length],
    ['pending', state.pendingLabel, state.pending.length],
  ] as const
  return (
    <section className="products card" aria-labelledby="products">
      <div className="tools">
        <h2 id="products" tabIndex={-1}>
          Состав заявки
        </h2>
        <div className="filters" role="group" aria-label="Отбор позиций">
          {filters.map(([id, label, count]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => changeFilter(id)}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Поиск по названию или артикулу"
            placeholder="Поиск по заявке"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button aria-label="Очистить поиск" onClick={() => setQuery('')}>
              <X size={15} />
            </button>
          )}
        </label>
      </div>
      <span role="status" className="sr">
        Показано позиций: {rows.length}
      </span>
      <table aria-labelledby="products">
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Ваша заявка</th>
            <th aria-hidden="true" />
            <th scope="col">Предложение поставщика</th>
            <th scope="col">Кол-во</th>
            <th scope="col" className="num">
              Цена за ед.
            </th>
            <th scope="col" className="num">
              Сумма
            </th>
            <th scope="col">
              <div>
                <Truck size={16} /> Отгрузка
              </div>
              <span>после оплаты</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <Row key={item.id} item={item} closed={state.closed} />
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty">
          {query ? 'По вашему запросу ничего не найдено' : 'В этой группе пока нет позиций'}
          <button
            className="link"
            onClick={() => {
              setQuery('')
              changeFilter('all')
            }}
          >
            Показать все позиции
          </button>
        </div>
      )}
      <div className="total">
        {state.total === null ? (
          'Стоимость появится после подбора'
        ) : (
          <>
            <span>
              Итого по счёту · {state.matched.length} из {state.items.length} позиций
            </span>
            <b>{money(state.total)}</b>
          </>
        )}
      </div>
    </section>
  )
}
