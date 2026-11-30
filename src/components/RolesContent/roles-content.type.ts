import { UseFormSetError } from 'react-hook-form'

import { NewRoleType, PermissionType, RoleType } from '@type/roles.type'

export interface RolesContentPropsType {
  role?: Partial<RoleType>
  title?: string
  standalone?: boolean
  immutable?: boolean
  onCancel?: () => void
  permissions: PermissionType[]
  saveRole: (
    formValue: RoleType | NewRoleType,
    setError: UseFormSetError<RoleType | NewRoleType>,
    onSaved?: () => void
  ) => Promise<boolean>
}
