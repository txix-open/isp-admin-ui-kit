import { LogoutOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, message, Popconfirm, Table, Tooltip } from 'antd'
import { ColumnsType } from 'antd/es/table'

import { SessionStatusKeysType, sessionStatuses } from '@constants/statuses'

import { getColumnSearchProps } from '@components/ColumnSearch'
import TableSearchControls from '@components/ColumnSearch/TableSearchControls'
import { highlightSearchMatch } from '@components/ColumnSearch/highlightSearchMatch'
import DownloadCsvButton from '@components/DownloadCsvButton'
import PageLayout, { PageAccessDenied } from '@components/PageLayout'
import { SecondaryActions } from '@components/PageLayout/SecondaryActions'
import {
  TableActionButton,
  TableActions,
  TableDate,
  TableEmpty,
  TableStatus
} from '@components/TableUI'
import { useCompactTable } from '@components/TableUI/useCompactTable'

import { notifyApiError } from '@utils/apiErrorNotifications'
import { getUserFullName } from '@utils/userUtils/getFullNameUtil'

import usePagePagination, { usePageWithinTotal } from '@hooks/usePagePagination'
import useRole from '@hooks/useRole'
import { useTableSearch } from '@hooks/useTableSearch'

import sessionServiceApi from '@services/sessionService'
import userServiceApi from '@services/userService'

import { PermissionKeysType } from '@type/roles.type'
import { SessionType } from '@type/session.type'

const limit = 10

const SessionsPage = () => {
  const { compact, tablet, toggle } = useCompactTable()
  const tableSearch = useTableSearch<SessionType>(
    ['userId', 'id', 'createdAt', 'expiredAt', 'status'],
    ['createdAt', 'expiredAt'],
    ['userId', 'status']
  )
  const { hasPermission } = useRole()
  const canView = hasPermission(PermissionKeysType.session_view)
  const canViewUsers = hasPermission(PermissionKeysType.user_view)
  const canRevoke = hasPermission(PermissionKeysType.session_revoke)
  const { page, offset, changePage } = usePagePagination(limit)
  const query = sessionServiceApi.useGetAllSessionsQuery(
    { limit, offset, ...tableSearch.searchParams },
    { skip: !canView }
  )
  const usersQuery = userServiceApi.useGetAllUsersQuery(undefined, {
    skip: !canView || !canViewUsers
  })
  const [revokeSession, revokeState] =
    sessionServiceApi.useRevokeSessionMutation()
  // currentData prevents showing the previous page under a new page number.
  const data = query.currentData
  usePageWithinTotal(limit, page, changePage, data?.totalCount)

  const handleRevoke = (id: number) => {
    if (!canRevoke || revokeState.isLoading) return
    return revokeSession(id)
      .unwrap()
      .then(() => {
        message.success('Сессия успешно завершена')
      })
      .catch((error) => {
        notifyApiError(error, 'Не удалось завершить сессию')
      })
  }

  const statusTones = {
    [SessionStatusKeysType.allowed]: 'success',
    [SessionStatusKeysType.revoked]: 'neutral',
    [SessionStatusKeysType.expired]: 'warning'
  } as const

  const renderStatus = (status: SessionStatusKeysType) => (
    <TableStatus tone={statusTones[status]}>
      {sessionStatuses[status] ?? status}
    </TableStatus>
  )

  const columns: ColumnsType<SessionType> = [
    {
      title: 'Пользователь',
      dataIndex: 'userId',
      ...getColumnSearchProps<SessionType>({
        title: 'Пользователь',
        type: 'select',
        options: (usersQuery.data ?? []).map((user) => ({
          value: user.id,
          label: getUserFullName(user)
        }))
      }),
      sorter: true,
      key: 'userId',
      className: 'admin-table-name',
      render: (id, record) => {
        const user = usersQuery.data?.find(
          (item) => String(item.id) === String(id)
        )
        const name = user ? getUserFullName(user) : `Пользователь #${id}`
        return compact ? (
          <>
            <div>{name}</div>
            <div className="admin-table-compact-details">
              <span className="admin-table-meta">Сессия #{record.id}</span>
              {renderStatus(record.status)}
            </div>
          </>
        ) : (
          name
        )
      }
    },
    {
      title: 'ID сессии',
      dataIndex: 'id',
      hidden: compact,
      ...getColumnSearchProps<SessionType>({
        title: 'ID сессии',
        type: 'number'
      }),
      sorter: true,
      key: 'id',
      render: (value) => highlightSearchMatch(value, tableSearch.query?.id),
      width: 140,
      className: 'admin-table-meta admin-table-number'
    },
    {
      title: 'Начало сессии',
      dataIndex: 'createdAt',
      hidden: compact && !tablet,
      width: tablet ? 170 : undefined,
      ...getColumnSearchProps<SessionType>({
        title: 'Начало сессии',
        type: 'date',
        showTime: true
      }),
      sorter: true,
      key: 'createdAt',
      render: (value) => <TableDate value={value} />
    },
    {
      title: 'Окончание сессии',
      dataIndex: 'expiredAt',
      hidden: compact,
      ...getColumnSearchProps<SessionType>({
        title: 'Окончание сессии',
        type: 'date',
        showTime: true
      }),
      sorter: true,
      key: 'expiredAt',
      render: (value) => <TableDate value={value} />
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      hidden: compact,
      ...getColumnSearchProps<SessionType>({
        title: 'Статус',
        type: 'select',
        options: Object.entries(sessionStatuses).map(([value, label]) => ({
          value,
          label
        }))
      }),
      sorter: true,
      key: 'status',
      width: 140,
      render: renderStatus
    },
    ...(canRevoke
      ? [
          {
            title: 'Действия',
            fixed: compact ? undefined : ('end' as const),
            key: 'actions',
            width: compact ? 90 : 112,
            align: 'right' as const,
            render: (_: unknown, record: SessionType) =>
              record.status === SessionStatusKeysType.allowed && (
                <TableActions>
                  <Popconfirm
                    title={`Завершить сессию #${record.id}?`}
                    description="Пользователю потребуется войти снова."
                    okText="Завершить"
                    okButtonProps={{ danger: true }}
                    cancelText="Отмена"
                    onConfirm={() => handleRevoke(record.id)}
                  >
                    <Tooltip title="Завершить сессию">
                      <TableActionButton
                        danger
                        data-cy="sessions-page__content__table__logout-btn"
                        aria-label={`Завершить сессию #${record.id}`}
                        icon={<LogoutOutlined />}
                        disabled={revokeState.isLoading}
                        loading={
                          revokeState.isLoading &&
                          revokeState.originalArgs === record.id
                        }
                      />
                    </Tooltip>
                  </Popconfirm>
                </TableActions>
              )
          }
        ]
      : [])
  ]

  if (!canView)
    return (
      <PageAccessDenied
        title="Пользовательские сессии"
        context="Пользователи и роли"
      />
    )

  return (
    <PageLayout
      className="sessions-page"
      title="Пользовательские сессии"
      context="Пользователи и роли"
      actions={
        <>
          <SecondaryActions>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => query.refetch()}
              loading={query.isFetching}
            >
              Обновить
            </Button>
            <DownloadCsvButton
              type="session"
              params={tableSearch.searchParams}
              disabled={query.isFetching || query.isError || !data?.totalCount}
            />
          </SecondaryActions>
        </>
      }
    >
      {query.isError && (
        <Alert
          type="error"
          showIcon
          title={
            data
              ? 'Не удалось обновить сессии. Показаны ранее загруженные данные.'
              : 'Не удалось загрузить сессии'
          }
          action={
            <Button
              icon={<ReloadOutlined />}
              onClick={() => query.refetch()}
              loading={query.isFetching}
            >
              Повторить
            </Button>
          }
        />
      )}
      {usersQuery.isError && (
        <Alert
          type="warning"
          showIcon
          title="Имена пользователей недоступны. Показаны идентификаторы."
          action={
            <Button
              onClick={() => usersQuery.refetch()}
              loading={usersQuery.isFetching}
            >
              Повторить
            </Button>
          }
        />
      )}
      <TableSearchControls
        query={tableSearch.query}
        order={tableSearch.order}
        columns={columns}
        options={{
          userId: (usersQuery.data ?? []).map((user) => ({
            value: user.id,
            label: getUserFullName(user)
          })),
          status: Object.entries(sessionStatuses).map(([value, label]) => ({
            value,
            label
          }))
        }}
        onRemove={tableSearch.removeFilter}
        onClearSort={tableSearch.clearSort}
        onReset={tableSearch.reset}
      />
      <div className="admin-table-toolbar">
        <p className="page-layout__summary" role="status">
          {query.isFetching
            ? 'Загрузка сессий…'
            : data
              ? `Всего сессий: ${data.totalCount}`
              : 'Список сессий недоступен'}
        </p>
        {toggle}
      </div>
      <Table<SessionType>
        onChange={tableSearch.handleTableChange}
        className={`page-layout__table admin-table ${compact ? 'admin-table--compact' : ''}`}
        size="middle"
        rowKey="id"
        loading={query.isFetching}
        dataSource={data?.items ?? []}
        columns={tableSearch.applyToColumns(columns)}
        tableLayout={compact ? 'fixed' : undefined}
        scroll={compact ? undefined : { x: 1000 }}
        pagination={{
          current: page,
          total: data?.totalCount ?? query.data?.totalCount ?? 0,
          pageSize: limit,
          showSizeChanger: false,
          hideOnSinglePage: true,
          onChange: changePage
        }}
        locale={{
          emptyText:
            query.isFetching || (query.isError && !data) ? null : (
              <TableEmpty
                description={
                  tableSearch.query
                    ? 'По заданным условиям сессии не найдены'
                    : 'Сессий пока нет'
                }
              >
                {tableSearch.query && (
                  <Button onClick={() => tableSearch.reset()}>
                    Сбросить всё
                  </Button>
                )}
              </TableEmpty>
            )
        }}
      />
    </PageLayout>
  )
}

export default SessionsPage
