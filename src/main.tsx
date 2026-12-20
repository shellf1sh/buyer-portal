import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Building2,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileText,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import Products from './Products'
import { money, order, snapshot, stages, stageFromUrl, type Filter, type Stage } from './order'
import '@fontsource-variable/inter'
import './style.css'

const pdf = '.' + order.invoice.url
const { payer } = order
type DialogName = 'payer' | 'invoice' | 'confirm' | 'demo'

function Dialog({
  title,
  children,
  wide,
  close,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={close}
      className={wide ? 'wide' : ''}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div>
        <header className="dialog-head">
          <h2 id="modal-heading">{title}</h2>
          <button aria-label="Закрыть" onClick={close}>
            <X size={21} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function DownloadInvoice() {
  return (
    <a className="primary" href={pdf} download={order.invoice.filename}>
      <Download size={18} />
      Скачать счёт <span>PDF</span>
    </a>
  )
}

function CopyNumber() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => setMessage(''), 2200)
      return () => clearTimeout(t)
    }
  }, [message])
  return (
    <button
      className="copy"
      aria-label="Скопировать номер заявки"
      title="Скопировать номер заявки"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(order.number)
          setMessage('Скопировано')
        } catch {
          setMessage('Скопируйте номер вручную')
        }
      }}
    >
      {message === 'Скопировано' ? <Check size={18} /> : <Copy size={17} />}
      <span role="status">{message}</span>
    </button>
  )
}

function App() {
  const [stage, setStage] = useState(() => stageFromUrl(location.search))
  const [dialog, setDialog] = useState<DialogName | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [reset, setReset] = useState(0)
  const state = snapshot(stage)
  const index = stages.findIndex((s) => s.id === stage)
  const count = state.matched.length
  const size = state.items.length
  const close = () => setDialog(null)
  const showPending = () => {
    setFilter('pending')
    setReset((n) => n + 1)
    requestAnimationFrame(() => {
      const heading = document.getElementById('products')
      heading?.focus({ preventScroll: true })
      heading?.scrollIntoView({ block: 'start' })
    })
  }
  function changeStage(next: Stage) {
    close()
    setStage(next)
    setFilter('all')
    setReset((n) => n + 1)
    const url = new URL(location.href)
    url.searchParams.set('stage', next)
    history.replaceState(null, '', url)
  }

  const pendingLink = (
    <button className="link" onClick={showPending}>
      {state.pending[0]?.clientName}
    </button>
  )
  const summary = {
    received: (
      <>
        <h2>Заявка принята</h2>
        <p>
          Получили все {size} позиций. Дальше подберём товары и уточним цены у поставщиков. От вас пока
          ничего не требуется.
        </p>
      </>
    ),
    matching: (
      <>
        <h2>
          Подобрано {count} из {size} позиций
        </h2>
        <p>
          Уточняем цену и срок отгрузки для позиции <span className="keep">«{pendingLink}»</span>. Пока
          от вас ничего не требуется.
        </p>
      </>
    ),
    review: (
      <>
        <h2>Проверьте предложение</h2>
        <p>
          Подобрали {count} позиций. Для позиции <span className="keep">«{pendingLink}»</span>{' '}
          предложения нет. Можно согласовать остальные.
        </p>
        <button className="primary compact" onClick={() => setDialog('confirm')}>
          Согласовать состав
        </button>
      </>
    ),
    done: (
      <>
        <h2>Состав согласован</h2>
        <p>
          Обработка завершена. В счёте {count} позиций. {pendingLink} исключён. Отгрузка начнётся после
          оплаты.
        </p>
      </>
    ),
  }[stage]

  return (
    <>
      <header className="bar">
        <div className="wrap">
          <div className="brand">
            <img src="./mark.svg" alt="" width="34" height="32" />
            Поток
          </div>
          <span className="subtitle">Кабинет покупателя</span>
          <button className="company" onClick={() => setDialog('payer')} aria-haspopup="dialog">
            <span>
              <Building2 size={19} />
            </span>
            <span>
              {payer.name}
              <small>Реквизиты плательщика</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          <h1>Заявка № {order.number}</h1>
          <CopyNumber />
          <button className="scenario" onClick={() => setDialog('demo')} aria-haspopup="dialog">
            <SlidersHorizontal size={16} />
            <span>
              Демо<span className="long">-режим</span>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
        <div className="overview">
          <section className="progress card" aria-label="Обработка заявки">
            <div className="hero">
              <div className="intro" aria-live="polite">
                <div className="badge">
                  <span />
                  {stages[index].name}
                </div>
                {summary}
              </div>
              <img className="illustration" src="./shipment.svg" alt="" />
            </div>
            <ol className="steps" aria-label="Этапы обработки">
              {stages.map((s, i) => (
                <li
                  key={s.id}
                  aria-current={index === i ? 'step' : undefined}
                  className={i < index || stage === 'done' ? 'finished' : i === index ? 'current' : ''}
                >
                  <span className="node">
                    {i < index || stage === 'done' ? <Check size={14} strokeWidth={3} /> : null}
                  </span>
                  <span className="sr">{i < index ? 'Пройдено: ' : i > index ? 'Далее: ' : ''}</span>
                  {s.name}
                </li>
              ))}
            </ol>
          </section>
          <section className="invoice card" aria-label="Счёт и оплата">
            <div className="invoice-head">
              <FileText size={19} />
              <h2>Счёт{state.hasInvoice && ' № ' + order.invoice.number}</h2>
              <span className={'pay' + (state.hasInvoice ? '' : ' inactive')}>{state.payment}</span>
            </div>
            {state.hasInvoice && state.total !== null ? (
              <>
                <div className="amount">{money(state.total)}</div>
                <p>
                  За {count} позиций.
                  {state.closed
                    ? ' Состав счёта окончательный.'
                    : ' После подбора итог может измениться.'}
                </p>
                <div className="actions">
                  <DownloadInvoice />
                  <button
                    className="preview"
                    title="Посмотреть счёт"
                    aria-label="Посмотреть счёт"
                    onClick={() => setDialog('invoice')}
                  >
                    <Eye size={20} />
                  </button>
                </div>
                <small>Учебный счёт, не для оплаты</small>
              </>
            ) : (
              <div className="upcoming">
                <h3>Счёт готовится</h3>
                <p>
                  Когда поставщик подтвердит цены, здесь появятся сумма и ссылка для скачивания PDF.
                </p>
              </div>
            )}
          </section>
        </div>
        <Products key={reset} state={state} filter={filter} changeFilter={setFilter} />
        <footer>
          Поток · Кабинет покупателя <span>Демонстрация на учебных данных</span>
        </footer>
      </main>
      {dialog === 'demo' && (
        <Dialog title="Демо-режим" close={close}>
          <div className="body">
            <p>Выберите этап обработки заявки. Переключение меняет только это демо.</p>
            <div className="options">
              {stages.map((s, i) => (
                <button key={s.id} aria-pressed={stage === s.id} onClick={() => changeStage(s.id)}>
                  <span>{i + 1}</span>
                  <div>
                    {s.name}
                    <small>{s.hint}</small>
                  </div>
                  {stage === s.id && <Check size={19} />}
                </button>
              ))}
            </div>
          </div>
        </Dialog>
      )}
      {dialog === 'payer' && (
        <Dialog title="Реквизиты плательщика" close={close}>
          <div className="body">
            <h3>{payer.name}</h3>
            <dl>
              {[
                ['ИНН', payer.inn],
                ['КПП', payer.kpp],
                ['Адрес', payer.address],
                ['Эл. почта', payer.email],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p>{payer.note}</p>
          </div>
        </Dialog>
      )}
      {dialog === 'invoice' && (
        <Dialog wide title={'Счёт № ' + order.invoice.number} close={close}>
          <div className="sheet">
            <img
              src="./materials/preview.png"
              alt={'Учебный счёт на ' + count + ' позиций, сумма ' + money(state.total!)}
            />
          </div>
          <div className="dialog-foot">
            <a className="link" href={pdf} target="_blank" rel="noreferrer">
              Открыть PDF
            </a>
            <DownloadInvoice />
          </div>
        </Dialog>
      )}
      {dialog === 'confirm' && (
        <Dialog title="Согласовать состав?" close={close}>
          <div className="body">
            <h3>
              {count} позиций на {money(state.total!)}
            </h3>
            <p>
              {state.pending[0].clientName} в предложение не входит. Это учебная заявка. Данные не
              отправляются, оплата не производится.
            </p>
          </div>
          <div className="dialog-foot">
            <button className="link" onClick={close}>
              Назад
            </button>
            <button className="primary" onClick={() => changeStage('done')}>
              Подтвердить в демо
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
