import { CloseOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { useLayoutEffect, useRef } from 'react'

import { dateFormats } from '@constants/date'

import type {
  TableSearchOrder,
  TableSearchQuery,
  TableSearchValue
} from '@type/table-search.type'

import './column-search.scss'

interface FilterOption {
  value: string | number
  label: string
}

interface TableSearchControlsProps<T> {
  query?: TableSearchQuery
  order?: TableSearchOrder
  columns: TableColumnsType<T>
  options: Record<string, FilterOption[]>
  onRemove: (field: string) => void
  onClearSort: () => void
  onReset: () => void
}

const formatFilter = (
  value: TableSearchValue,
  options: FilterOption[] = []
) => {
  if (typeof value === 'object' && !Array.isArray(value)) {
    return [value.from, value.to]
      .map((date) => dayjs(date).format(dateFormats.fullFormat))
      .join(' — ')
  }

  const values = Array.isArray(value) ? value : [value]
  return values
    .map(
      (item) => options.find((option) => option.value === item)?.label ?? item
    )
    .join(', ')
}

const TableSearchControls = <T,>({
  query,
  order,
  columns,
  options,
  onRemove,
  onClearSort,
  onReset
}: TableSearchControlsProps<T>) => {
  const root = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<{
    scope: HTMLElement
    index: number
    field?: string
    sorting: boolean
  } | null>(null)

  const changeWithFocus = (
    button: HTMLElement,
    action: () => void,
    field?: string,
    sorting = false
  ) => {
    const scope = root.current?.closest<HTMLElement>('.page-layout')
    if (scope) {
      const chips = Array.from(
        root.current?.querySelectorAll<HTMLElement>('li button') ?? []
      )
      pendingFocus.current = {
        scope,
        index: Math.max(0, chips.indexOf(button)),
        field,
        sorting
      }
    }
    action()
  }

  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    pendingFocus.current = null
    const chips = Array.from(
      root.current?.querySelectorAll<HTMLButtonElement>('li button') ?? []
    )
    const remaining = chips[Math.min(pending.index, chips.length - 1)]
    if (remaining) {
      remaining.focus()
      return
    }
    const headers = Array.from(
      pending.scope.querySelectorAll<HTMLElement>('[data-table-field]')
    )
    const column = headers.find(
      (header) => header.dataset.tableField === pending.field
    )
    const selector = pending.sorting
      ? '.ant-table-column-sorters'
      : '.ant-table-filter-trigger'
    const trigger = column
      ? column.querySelector<HTMLElement>(selector)
      : pending.field
        ? null
        : pending.scope.querySelector<HTMLElement>(selector)
    const toggle = pending.scope.querySelector<HTMLElement>(
      '[data-table-view-toggle]'
    )
    const target = trigger?.getClientRects().length
      ? trigger
      : (toggle ??
        pending.scope.querySelector<HTMLElement>('.page-header__title'))
    if (target) {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
  }, [query, order])

  if (!query && !order) return null

  const getColumnName = (field: string) => {
    const { title } =
      columns.find(
        (column) => 'dataIndex' in column && column.dataIndex === field
      ) ?? {}
    return typeof title === 'string' ? title : field
  }

  return (
    <div className="admin-table-filters" ref={root}>
      <ul
        className="admin-table-filters__list"
        aria-label="Активные фильтры и сортировка"
      >
        {Object.entries(query ?? {}).map(([field, value]) => {
          const name = getColumnName(field)
          const label = `${name}: ${formatFilter(value, options[field])}`

          return (
            <li key={field}>
              <Button
                size="small"
                icon={<CloseOutlined />}
                aria-label={`Удалить фильтр «${name}»`}
                title={label}
                onClick={(event) =>
                  changeWithFocus(
                    event.currentTarget,
                    () => onRemove(field),
                    field
                  )
                }
              >
                <span className="admin-table-filters__label">{label}</span>
              </Button>
            </li>
          )
        })}
        {order && (
          <li>
            <Button
              size="small"
              icon={<CloseOutlined />}
              aria-label="Сбросить сортировку"
              onClick={(event) =>
                changeWithFocus(
                  event.currentTarget,
                  onClearSort,
                  order.field,
                  true
                )
              }
            >
              <span className="admin-table-filters__label">
                {getColumnName(order.field)}
                {order.type === 'asc' ? ' ↑' : ' ↓'}
              </span>
            </Button>
          </li>
        )}
      </ul>
      <Button
        size="small"
        type="link"
        onClick={(event) => changeWithFocus(event.currentTarget, onReset)}
      >
        Сбросить всё
      </Button>
    </div>
  )
}

export default TableSearchControls
