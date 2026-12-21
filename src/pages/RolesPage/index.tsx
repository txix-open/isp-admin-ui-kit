import { ClearOutlined, PlusOutlined } from '@ant-design/icons'
import { Alert, Button, List, message, Result, Tooltip } from 'antd'
import { Column, EmptyData, NoData } from 'isp-ui-kit'
import { UseFormSetError } from 'react-hook-form'
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams
} from 'react-router-dom'

import DownloadCsvButton from '@components/DownloadCsvButton'
import PageLayout, { PageBackButton, PageLoading } from '@components/PageLayout'
import { SecondaryActions } from '@components/PageLayout/SecondaryActions'
import RolesContent from '@components/RolesContent'

import { notifyApiError } from '@utils/apiErrorNotifications'
import { setUrlValue } from '@utils/columnLayoutUtils'
import { irreversibleDelete } from '@utils/deleteConfirmation'
import { filterFirstColumnItems } from '@utils/firstColumnUtils'

import { useAppDispatch } from '@hooks/redux'
import { useMobileWorkspace } from '@hooks/useMobileWorkspace'
import useRole from '@hooks/useRole'

import roleApi from '@services/roleService'
import userServiceApi from '@services/userService'

import { fetchProfile } from '@stores/redusers/ActionCreators'

import { routePaths } from '@routes/routePaths'

import { NewRoleType, PermissionKeysType, RoleType } from '@type/roles.type'

import './roles-page.scss'

const roleSortableFields: { value: keyof RoleType; label: string }[] = [
  { value: 'name', label: 'Наименование' },
  { value: 'id', label: 'Идентификатор' },
  { value: 'createdAt', label: 'Дата создания' },
  { value: 'updatedAt', label: 'Дата обновления' }
]

const RolesPage = () => {
  const { id: selectedItemId = '' } = useParams()
  const navigate = useNavigate()
  const mobile = useMobileWorkspace()
  const { hasPermission } = useRole()
  const isNew = selectedItemId === 'new'
  // Доступ к странице и пункту меню определяется правом role_view.
  const isPageAvailable = hasPermission(PermissionKeysType.role_view)
  const isAddRolePermissions = hasPermission(PermissionKeysType.role_add)
  const [searchParams, setSearchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const searchValue = searchParams.get('search') || ''
  // Поле и направление сортировки из URL проверяются: неизвестное поле
  // сортировку не включает, пропущенное направление совпадает с
  // переключателем списка (возрастание).
  const rawSort = searchParams.get('sort') || ''
  const rawDirection = searchParams.get('direction') || ''
  const sortValue = roleSortableFields.some((field) => field.value === rawSort)
    ? rawSort
    : ''
  const directionValue = sortValue
    ? rawDirection === 'desc'
      ? 'desc'
      : 'asc'
    : ''
  const permissionsQuery = userServiceApi.useGetAllPermissionsQuery(undefined, {
    skip: !isPageAvailable || (isNew && !isAddRolePermissions)
  })
  const rolesQuery = roleApi.useGetAllRolesQuery(undefined, {
    skip: !isPageAvailable || isNew
  })
  const permissionList = permissionsQuery.data ?? []
  const data = rolesQuery.data ?? []
  const [createRole] = roleApi.useCreateRoleMutation()
  const [updateRole] = roleApi.useUpdateRoleMutation()
  const [removeRole, { isLoading: isRemoving }] =
    roleApi.useRemoveRoleMutation()

  const isRemoveRolePermissions = hasPermission(PermissionKeysType.role_delete)
  const isLoading = permissionsQuery.isLoading || rolesQuery.isLoading
  const isFetching = permissionsQuery.isFetching || rolesQuery.isFetching
  const isError = permissionsQuery.isError || rolesQuery.isError
  const hasRequiredData =
    permissionsQuery.data !== undefined &&
    (isNew || rolesQuery.data !== undefined)

  const selectedRoleId = isNew ? '' : selectedItemId

  const openRole = (id: string, replace = false): void => {
    const params = new URLSearchParams(searchParams)
    params.delete('create')
    navigate(
      {
        pathname: `${routePaths.roles}/${id}`,
        search: params.toString()
      },
      { replace }
    )
  }
  const setSelectedItemId = (id: string) => openRole(id)
  const goToList = () =>
    navigate({ pathname: routePaths.roles, search: searchParams.toString() })
  const handleOnChangeSearchValue = (value: string): void => {
    setUrlValue(value, setSearchParams, 'search', true)
  }

  // Поиск и сортировка применяются к загруженному списку ролей.
  const hasListConditions = Boolean(searchValue || sortValue || directionValue)
  const resetListConditions = (): void => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        params.delete('search')
        params.delete('sort')
        params.delete('direction')
        return params
      },
      { replace: true }
    )
  }

  const openCreate = () => openRole('new')

  const handleUpdateRole = (
    formValue: RoleType | NewRoleType,
    setError: UseFormSetError<RoleType>,
    onSaved?: () => void
  ) => {
    return updateRole(formValue as RoleType)
      .unwrap()
      .then(() => {
        onSaved?.()
        dispatch(fetchProfile())
        message.success('Роль успешно сохранена').then()
        return true
      })
      .catch((error) => {
        const { status } = error
        if (status === 409) {
          setError('name', {
            message: 'Роль с таким названием уже существует'
          })
        }
        notifyApiError(error, 'Не удалось сохранить роль')
        return false
      })
  }

  const handleCreateRole = (
    formValue: NewRoleType,
    setError: UseFormSetError<NewRoleType>,
    onSaved?: () => void
  ) => {
    return createRole(formValue)
      .unwrap()
      .then((res) => {
        onSaved?.()
        message.success('Роль успешно создана')
        openRole(res.id.toString(), true)
        return true
      })
      .catch((error) => {
        const { status } = error
        if (status === 409) {
          setError('name', {
            message: 'Роль с таким названием уже существует'
          })
        }
        notifyApiError(error, 'Не удалось добавить роль')
        return false
      })
  }

  const handleRemoveRole = (id: string) => {
    if (!isRemoveRolePermissions || isRemoving) return
    const idAsNumber = parseInt(id, 10)
    return removeRole(idAsNumber)
      .unwrap()
      .then(() => {
        message.success('Роль удалена').then()
        setSelectedItemId('')
      })
      .catch((error) => notifyApiError(error, 'Не удалось удалить роль'))
  }

  const retryLoading = () => {
    if (permissionsQuery.isError) void permissionsQuery.refetch()
    if (rolesQuery.isError) void rolesQuery.refetch()
  }

  if (searchParams.get('create') === 'role') {
    const params = new URLSearchParams(searchParams)
    params.delete('create')
    return (
      <Navigate
        replace
        to={{ pathname: `${routePaths.roles}/new`, search: params.toString() }}
      />
    )
  }

  if (!isPageAvailable) {
    return (
      <PageLayout
        title={isNew ? 'Новая роль' : 'Роли пользователей'}
        context={isNew ? 'Создание роли' : 'Пользователи и роли'}
      >
        <Result status="403" title="Нет доступа к ролям пользователей" />
      </PageLayout>
    )
  }

  // Прямой переход к созданию без role_add не открывает форму.
  if (isNew && !isAddRolePermissions) {
    return (
      <PageLayout title="Новая роль" context="Создание роли">
        <Result status="403" title="Нет доступа к созданию роли" />
      </PageLayout>
    )
  }

  if (isLoading) {
    return (
      <PageLayout
        title={isNew ? 'Новая роль' : 'Роли пользователей'}
        context={isNew ? 'Создание роли' : 'Пользователи и роли'}
      >
        <PageLoading label="Загрузка ролей и прав" />
      </PageLayout>
    )
  }

  if (isError && !hasRequiredData) {
    return (
      <PageLayout
        title={isNew ? 'Новая роль' : 'Роли пользователей'}
        context={isNew ? 'Создание роли' : 'Пользователи и роли'}
        back={
          <PageBackButton onClick={goToList}>К списку ролей</PageBackButton>
        }
      >
        <Result
          status="error"
          title="Не удалось загрузить роли и права"
          extra={
            <Button type="primary" onClick={retryLoading} loading={isFetching}>
              Повторить
            </Button>
          }
        />
      </PageLayout>
    )
  }

  if (isNew) {
    return (
      <RolesContent
        standalone
        title="Новая роль"
        permissions={permissionList}
        saveRole={handleCreateRole}
        onCancel={goToList}
      />
    )
  }

  const currentRole = data
    ? data.find((item) => item.id.toString() === selectedRoleId)
    : null
  const renderItems = (item: RoleType) => (
    <List.Item data-cy="role-item">
      <Tooltip mouseEnterDelay={1} title={item.name}>
        <List.Item.Meta
          title={item.name}
          description={<span>id: {item.id}</span>}
        />
      </Tooltip>
    </List.Item>
  )

  const renderMainContent = () => {
    if (!selectedRoleId) {
      return <EmptyData />
    }

    if (!currentRole) {
      return (
        <NoData
          content={
            <Result
              status="404"
              title="Роль не найдена"
              subTitle="Возможно, роль была удалена. Выберите другую роль в списке."
            />
          }
        />
      )
    }

    return (
      <RolesContent
        key={selectedRoleId}
        immutable={currentRole.immutable}
        saveRole={handleUpdateRole}
        permissions={permissionList}
        role={currentRole}
        onCancel={goToList}
      />
    )
  }

  return (
    <PageLayout
      split
      className="roles-screen"
      title="Роли пользователей"
      context="Пользователи и роли"
      actions={
        !(mobile && selectedRoleId) && (
          <>
            <SecondaryActions>
              <DownloadCsvButton
                type="role"
                disabled={
                  hasListConditions ||
                  rolesQuery.isFetching ||
                  rolesQuery.isError ||
                  data.length === 0
                }
              />
            </SecondaryActions>
            {isAddRolePermissions && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={openCreate}
              >
                Новая роль
              </Button>
            )}
          </>
        )
      }
    >
      {hasListConditions && (
        <p className="page-layout__summary">
          Для выгрузки CSV снимите поиск и сортировку списка.
        </p>
      )}
      <section className="roles-page" data-selected={Boolean(selectedRoleId)}>
        <Column
          sortableFields={roleSortableFields}
          sortValue={sortValue as keyof RoleType}
          onChangeSortValue={(value) =>
            setUrlValue(value, setSearchParams, 'sort', true)
          }
          directionValue={directionValue}
          onChangeDirectionValue={(value) =>
            setUrlValue(value, setSearchParams, 'direction', true)
          }
          title="Список ролей"
          extraTitle={
            hasListConditions ? (
              <Button
                icon={<ClearOutlined aria-hidden />}
                title="Сбросить поиск и сортировку списка"
                onClick={resetListConditions}
              >
                Сбросить всё
              </Button>
            ) : undefined
          }
          searchPlaceholder="Введите имя или id"
          showUpdateBtn={false}
          items={filterFirstColumnItems(data, searchValue)}
          showAddBtn={false}
          showRemoveBtn={isRemoveRolePermissions && !isNew}
          onAddItem={openCreate}
          onRemoveItem={handleRemoveRole}
          loadingRemove={isRemoving}
          removeConfirmDescription={
            currentRole
              ? `Удалить роль «${currentRole.name}»? ${irreversibleDelete}`
              : undefined
          }
          onChangeSearchValue={handleOnChangeSearchValue}
          renderItems={renderItems}
          searchValue={searchValue}
          selectedItemId={selectedRoleId}
          setSelectedItemId={setSelectedItemId}
        />
        <div className="roles-page__content workspace-card">
          {selectedRoleId && (
            <PageBackButton
              className="roles-page__back-to-list"
              onClick={goToList}
            >
              К списку ролей
            </PageBackButton>
          )}
          {isError && (
            <Alert
              type="warning"
              showIcon
              title="Не удалось обновить данные. Введённые изменения сохранены в форме."
              action={
                <Button onClick={retryLoading} loading={isFetching}>
                  Повторить
                </Button>
              }
            />
          )}
          {renderMainContent()}
        </div>
      </section>
    </PageLayout>
  )
}

export default RolesPage
