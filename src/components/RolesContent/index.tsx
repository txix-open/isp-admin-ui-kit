import { message, Table, TableColumnType, TableProps } from 'antd'
import { FormInput } from 'isp-ui-kit'
import { useId, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { ValidationRules } from '@constants/form/validationRules'

import AgreementModal from '@widgets/AgreementModal'

import EditorActions from '@components/EditorActions'
import { PageBackButton, PageHeader } from '@components/PageLayout'
import { RolesContentPropsType } from '@components/RolesContent/roles-content.type'

import { hasRoleChanges } from '@utils/formChanges'

import { useColumnSearch } from '@hooks/useColumnsSearch'
import useRole from '@hooks/useRole'
import useUnsavedChanges from '@hooks/useUnsavedChanges'

import { PermissionKeysType, PermissionType, RoleType } from '@type/roles.type'

import '../TableUI/table-ui.scss'
import './roles-content.scss'

const newRole: Partial<RoleType> = {
  externalGroup: '',
  name: '',
  permissions: []
}

type PermissionTableOnChange = NonNullable<
  TableProps<PermissionType>['onChange']
>
type PermissionTableFilters = Parameters<PermissionTableOnChange>[1]

const RolesContent = ({
  role,
  permissions,
  saveRole,
  title = 'Роль пользователя',
  immutable = false,
  onCancel,
  standalone = false
}: RolesContentPropsType) => {
  const formId = useId()
  const {
    control,
    formState: { defaultValues, isSubmitting },
    setError,
    handleSubmit,
    reset
  } = useForm<RoleType>({
    defaultValues: role ?? newRole,
    mode: 'onChange'
  })
  const values = useWatch({ control })
  const hasChanges = hasRoleChanges(values, defaultValues ?? {})
  const { hasPermission } = useRole()
  const { getColumnSearchProps } = useColumnSearch<PermissionType>()

  const [openModal, setOpenModal] = useState<boolean>(false)
  const [filteredInfo, setFilteredInfo] = useState<PermissionTableFilters>({})
  // Единый результат проверки права: доступность формы и обработчики
  // сохранения используют одну и ту же проверку.
  const canSaveRole = (): boolean =>
    !immutable &&
    hasPermission(
      role ? PermissionKeysType.role_update : PermissionKeysType.role_add
    )
  const isSaveBtnAvailable = canSaveRole()
  const draftGuard = useUnsavedChanges({
    dirty: hasChanges && isSaveBtnAvailable && !immutable,
    busy: isSubmitting,
    label: role ? `Роль «${role.name}»` : 'Новая роль'
  })

  const requestSave = handleSubmit(() => {
    if (!hasChanges || !canSaveRole() || isSubmitting) return
    setOpenModal(true)
  })

  const confirmSave = (changeMessage: string) => {
    if (!hasChanges || isSubmitting) return

    // При потере права после открытия подтверждения запрос не отправляем.
    if (!canSaveRole()) {
      message.error('Недостаточно прав для сохранения роли')
      setOpenModal(false)
      return
    }

    const reason = changeMessage.trim()
    if (!reason) {
      message.error('Укажите причину изменений')
      return
    }

    return handleSubmit((values) => {
      return saveRole(
        { ...values, changeMessage: reason },
        setError,
        draftGuard.markSaved
      ).then((saved) => {
        if (saved) {
          draftGuard.markSaved()
          reset(values)
          setOpenModal(false)
        }
      })
    })()
  }

  const columns: TableColumnType<PermissionType>[] = [
    {
      title: 'Действие',
      dataIndex: 'name',
      ...getColumnSearchProps('name', filteredInfo)
    },
    {
      title: 'Ключ в системе',
      dataIndex: 'key',
      className: 'admin-table-meta',
      ...getColumnSearchProps('key', filteredInfo)
    }
  ]

  const handleTableChange: PermissionTableOnChange = (_, filters) => {
    setFilteredInfo(filters)
  }

  const renderFormTable = () => (
    <Controller
      control={control}
      name="permissions"
      render={({ field: { value, onChange } }) => (
        <Table
          className="admin-table"
          columns={columns}
          dataSource={permissions}
          onChange={handleTableChange}
          pagination={false}
          rowKey="key"
          sticky
          tableLayout="fixed"
          rowSelection={{
            selectedRowKeys: value,
            type: 'checkbox',
            columnWidth: 40,
            onChange: (selectedRowKeys) => {
              onChange(selectedRowKeys)
            },
            getCheckboxProps: () => ({
              disabled: immutable || !isSaveBtnAvailable || isSubmitting
            })
          }}
        />
      )}
    />
  )

  return (
    <>
      {openModal && (
        <AgreementModal
          open
          destroyOnHidden
          onCancel={() => {
            if (!isSubmitting) setOpenModal(false)
          }}
          confirmLoading={isSubmitting}
          cancelButtonProps={{ disabled: isSubmitting }}
          closable={!isSubmitting}
          mask={{ closable: !isSubmitting }}
          keyboard={!isSubmitting}
          okText={role ? 'Сохранить изменения' : 'Создать роль'}
          cancelText="Отмена"
          title={
            role ? 'Подтвердите изменение роли' : 'Подтвердите создание роли'
          }
          description={role ? 'Причина изменений' : 'Причина создания роли'}
          onConfirm={confirmSave}
        />
      )}
      <form
        id={formId}
        className={`roles-content${standalone ? ' roles-content--standalone' : ''}`}
        onSubmit={requestSave}
      >
        <PageHeader
          className="roles-content__header"
          level={standalone ? 1 : 2}
          focusOnMount
          title={role?.name || title}
          context={
            role
              ? isSaveBtnAvailable
                ? 'Редактирование роли'
                : 'Просмотр роли'
              : 'Создание роли'
          }
          back={
            standalone && onCancel ? (
              <PageBackButton
                disabled={isSubmitting}
                onClick={() => draftGuard.requestLeave(onCancel)}
              >
                К списку ролей
              </PageBackButton>
            ) : undefined
          }
          description={
            !role
              ? 'Заполните название и выберите права. Роль появится после подтверждения создания.'
              : undefined
          }
          actions={
            isSaveBtnAvailable && (
              <EditorActions
                formId={formId}
                submitText={role ? 'Сохранить изменения' : 'Создать роль'}
                compactSubmitText={role ? 'Сохранить' : 'Создать'}
                disabled={!hasChanges}
                busy={isSubmitting}
                onCancel={() => onCancel && draftGuard.requestLeave(onCancel)}
                testId="roles-content__header__save-button"
              />
            )
          }
        />
        <div className="roles-content__body">
          <div className="roles-content__wrap-input">
            <FormInput
              data-cy="roles-content__input__name"
              rules={{ required: ValidationRules.required }}
              label="Наименование&nbsp;роли"
              name="name"
              control={control}
              disabled={!isSaveBtnAvailable || isSubmitting}
            />
            <FormInput
              data-cy="roles-content__input__external-group"
              label="Группы ФРИИПа"
              name="externalGroup"
              control={control}
              disabled={!isSaveBtnAvailable || isSubmitting}
            />
          </div>
          <div className="roles-content__permissions">
            <div className="roles-content__permissions__header">
              <h3>Права доступа</h3>
              <span role="status">
                Выбрано: {values.permissions?.length ?? 0}
              </span>
            </div>
            {renderFormTable()}
          </div>
        </div>
        {isSaveBtnAvailable && onCancel && (
          <EditorActions
            footer
            formId={formId}
            submitText={role ? 'Сохранить изменения' : 'Создать роль'}
            compactSubmitText={role ? 'Сохранить' : 'Создать'}
            disabled={!hasChanges}
            busy={isSubmitting}
            onCancel={() => draftGuard.requestLeave(onCancel)}
            testId="roles-content__footer__save-button"
          />
        )}
      </form>
    </>
  )
}

export default RolesContent
