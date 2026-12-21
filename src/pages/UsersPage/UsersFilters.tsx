import {
  FilterOutlined,
  ClearOutlined,
  CloseOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { Button, Input, Select } from 'antd'
import { useRef, useState } from 'react'

import type { UserFilters } from './userFilters'

type UsersFiltersProps = {
  filters: UserFilters
  roleOptions: { value: number; label: string }[]
  onChange: (name: 'search' | 'role' | 'status', value: string) => void
  onReset: () => void
  hasTableFilters?: boolean
}

const UsersFilters = ({
  filters,
  roleOptions,
  onChange,
  onReset,
  hasTableFilters = false
}: UsersFiltersProps) => {
  const toggle = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const activeFilters: { name: 'search' | 'role' | 'status'; label: string }[] =
    []
  if (filters.search.trim()) {
    activeFilters.push({
      name: 'search',
      label: `Поиск: ${filters.search.trim()}`
    })
  }
  if (filters.roleId !== undefined) {
    const role = roleOptions.find(({ value }) => value === filters.roleId)
    activeFilters.push({
      name: 'role',
      label: `Роль: ${role?.label ?? filters.roleId}`
    })
  }
  if (filters.status !== 'all') {
    const status =
      filters.status === 'blocked' ? 'Заблокированы' : 'Не заблокированы'
    activeFilters.push({ name: 'status', label: `Статус: ${status}` })
  }

  return (
    <div
      className="users-page__filters"
      role="search"
      data-expanded={expanded}
      aria-label="Поиск и фильтры пользователей"
    >
      <label className="users-page__filters__search">
        <span>Поиск в списке</span>
        <Input
          id="users-search-filter"
          allowClear
          prefix={<SearchOutlined />}
          value={filters.search}
          placeholder="Имя, фамилия, email или ID"
          aria-label="Поиск по загруженному списку"
          onChange={(event) => onChange('search', event.target.value)}
        />
      </label>
      <Button
        ref={toggle}
        className="users-page__filters__toggle"
        icon={<FilterOutlined />}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        Фильтры
      </Button>
      <div className="users-page__filters__select">
        <label htmlFor="users-role-filter">Роль</label>
        <Select
          id="users-role-filter"
          aria-label="Роль пользователя"
          allowClear
          showSearch={{ optionFilterProp: 'label' }}
          placeholder="Все роли"
          value={filters.roleId}
          options={roleOptions}
          onChange={(value) =>
            onChange('role', value === undefined ? '' : String(value))
          }
        />
      </div>
      <div className="users-page__filters__select">
        <label htmlFor="users-status-filter">Статус</label>
        <Select
          id="users-status-filter"
          aria-label="Статус пользователя"
          value={filters.status}
          options={[
            { value: 'all', label: 'Все статусы' },
            { value: 'active', label: 'Не заблокированы' },
            { value: 'blocked', label: 'Заблокированы' }
          ]}
          onChange={(value) => onChange('status', value === 'all' ? '' : value)}
        />
      </div>
      <Button
        className="users-page__filters__reset"
        icon={<ClearOutlined />}
        disabled={!activeFilters.length && !filters.search && !hasTableFilters}
        onClick={onReset}
      >
        Сбросить всё
      </Button>
      {activeFilters.length > 0 && (
        <ul
          className="users-page__filters__active"
          aria-label="Активные фильтры"
        >
          {activeFilters.map(({ name, label }) => (
            <li key={name}>
              <Button
                size="small"
                icon={<CloseOutlined />}
                iconPlacement="end"
                title={label}
                aria-label={`Снять фильтр «${label}»`}
                onClick={(event) => {
                  const control = event.currentTarget
                    .closest('[role="search"]')
                    ?.querySelector<HTMLElement>(`#users-${name}-filter`)
                  onChange(name, '')
                  if (control?.getClientRects().length) control.focus()
                  else toggle.current?.focus()
                }}
              >
                <span className="users-page__filters__active-label">
                  {label}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default UsersFilters
