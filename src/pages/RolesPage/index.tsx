import { List, message, Spin, Tooltip } from 'antd'
import { Column, EmptyData, NoData } from 'isp-ui-kit'
import { useEffect } from 'react'
import { UseFormSetError } from 'react-hook-form'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams
} from 'react-router-dom'

import DownloadCsvButton from '@components/DownloadCsvButton'
import RolesContent from '@components/RolesContent'

import { setUrlValue } from '@utils/columnLayoutUtils'
import { filterFirstColumnItems } from '@utils/firstColumnUtils'

import { useAppDispatch } from '@hooks/redux'
import useRole from '@hooks/useRole'

import roleApi from '@services/roleService'
import userServiceApi from '@services/userService'

import { fetchProfile } from '@stores/redusers/ActionCreators'

import { routePaths } from '@routes/routePaths'

import { NewRoleType, PermissionKeysType, RoleType } from '@type/roles.type'

import './roles-page.scss'

const RolesPage = () => {
  const { id: selectedItemId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const fromApp = location.state?.fromApp || false
  const { role, hasPermission } = useRole()
  const [searchParams, setSearchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const searchValue = searchParams.get('search') || ''
  const sortValue = searchParams.get('sort') || ''
  const directionValue = searchParams.get('direction') || ''
  const { data: permissionList = [], isLoading: isPermissionLoading } =
    userServiceApi.useGetAllPermissionsQuery()
  const { data = [], isLoading: isRolesLoading } = roleApi.useGetAllRolesQuery()
  const [createRole] = roleApi.useCreateRoleMutation()
  const [updateRole] = roleApi.useUpdateRoleMutation()
  const [removeRole] = roleApi.useRemoveRoleMutation()

  const isPageAvailable = hasPermission(PermissionKeysType.role_view)
  const isUpdateRolePermissions = hasPermission(PermissionKeysType.role_update)
  const isAddRolePermissions = hasPermission(PermissionKeysType.role_add)
  const isRemoveRolePermissions = hasPermission(PermissionKeysType.role_delete)
  const isLoading = isPermissionLoading || isRolesLoading

  const isNew = selectedItemId === 'new'

  useEffect(() => {
    if (!fromApp) {
      navigate(routePaths.roles)
    }
  }, [fromApp])

  useEffect(() => {
    if (!isPageAvailable) {
      navigate(routePaths.home)
    }
  }, [isPageAvailable])

  useEffect(() => {
    if (!role) {
      navigate(routePaths.error)
    }
  }, [role])

  const setSelectedItemId = (id: string): void => {
    const params = new URLSearchParams(searchParams)
    navigate(
      {
        pathname: `${routePaths.roles}/${id}`,
        search: params.toString()
      },
      { replace: true, state: { fromApp: true } }
    )
  }

  const handleOnChangeSearchValue = (value: string): void => {
    setUrlValue(value, setSearchParams, 'search')
  }

  const handeOnAddItem = () => setSelectedItemId('new')

  const handleUpdateRole = (
    formValue: RoleType | NewRoleType,
    setError: UseFormSetError<RoleType>
  ) => {
    if (!isUpdateRolePermissions) {
      message.error('Недостаточно прав для сохранения роли')
      return
    }

    updateRole(formValue as RoleType)
      .unwrap()
      .then(() => {
        dispatch(fetchProfile())
        message.success('Элемент успешно добавлен').then()
      })
      .catch((error) => {
        const { status } = error
        if (status === 409) {
          setError('name', {
            message: 'Роль с таким названием уже существует'
          })
        }
        message.error('Не удалось сохранить роль')
      })
  }

  const handleCreateRole = (
    formValue: NewRoleType,
    setError: UseFormSetError<NewRoleType>
  ) => {
    createRole(formValue)
      .unwrap()
      .then((res) => {
        message.success('Элемент успешно добавлен').then()
        setSelectedItemId(res.id.toString())
      })
      .catch((error) => {
        const { status } = error
        if (status === 409) {
          setError('name', {
            message: 'Роль с таким названием уже существует'
          })
        }
        message.error('Не удалось добавить роль').then()
      })
  }

  const handleRemoveRole = (id: string) => {
    const idAsNumber = parseInt(id, 10)
    removeRole(idAsNumber)
      .unwrap()
      .then(() => {
        message.success('Элемент успешно удален').then()
        setSelectedItemId('')
      })
      .catch(() => message.error('Не удалось удалить роль'))
  }

  if (isLoading) {
    return <Spin />
  }

  const currentRole = data
    ? data.find((item) => item.id.toString() === selectedItemId)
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
    if (isNew) {
      if (!isAddRolePermissions) return <NoData />

      return (
        <RolesContent
          canSaveRole={isAddRolePermissions}
          saveRole={handleCreateRole}
          permissions={permissionList}
          title="Добавить"
        />
      )
    }

    if (!selectedItemId) {
      return <EmptyData />
    }

    if (!currentRole) {
      return <NoData />
    }

    return (
      <RolesContent
        immutable={currentRole.immutable}
        canSaveRole={isUpdateRolePermissions}
        saveRole={handleUpdateRole}
        permissions={permissionList}
        role={currentRole}
      />
    )
  }

  return (
    <section className="roles-page">
      <Column
        sortableFields={[
          { value: 'name', label: 'Наименование' },
          { value: 'id', label: 'Идентификатор' },
          { value: 'createdAt', label: 'Дата создания' },
          { value: 'updatedAt', label: 'Дата обновления' }
        ]}
        sortValue={sortValue as keyof RoleType}
        onChangeSortValue={(value) =>
          setUrlValue(value, setSearchParams, 'sort')
        }
        directionValue={directionValue}
        onChangeDirectionValue={(value) =>
          setUrlValue(value, setSearchParams, 'direction')
        }
        title="Роли пользователей"
        extraTitle={
          isPageAvailable && (
            <DownloadCsvButton
              type="role"
              iconOnly
              disabled={isLoading || data.length === 0}
            />
          )
        }
        searchPlaceholder="Введите имя или id"
        showUpdateBtn={false}
        items={filterFirstColumnItems(data, searchValue)}
        showAddBtn={isAddRolePermissions}
        showRemoveBtn={isRemoveRolePermissions}
        onAddItem={handeOnAddItem}
        onRemoveItem={handleRemoveRole}
        onChangeSearchValue={handleOnChangeSearchValue}
        renderItems={renderItems}
        searchValue={searchValue}
        selectedItemId={selectedItemId}
        setSelectedItemId={setSelectedItemId}
      />
      <div className="roles-page__content">{renderMainContent()}</div>
    </section>
  )
}

export default RolesPage
