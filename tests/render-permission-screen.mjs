import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const root = resolve(import.meta.dirname, '..')
const h = React.createElement
const noop = () => {}
const defaultModule = (value) => ({ __esModule: true, default: value })

export function renderPermissionScreen(screen, options = {}) {
  const granted = options.granted ?? ['role_view']
  // Разрешения профиля можно отделить от выданных ролей прав.
  const profilePermissions = options.profilePermissions ?? granted
  const role = {
    id: 1,
    name: 'Роль',
    externalGroup: '',
    permissions: [],
    immutable: false
  }
  const profile = {
    firstName: 'Иван',
    lastName: 'Иванов',
    roleNames: [],
    permissions: profilePermissions
  }
  const errors = []
  const saves = []
  const requests = []
  let confirmation
  const Context = React.createContext({
    changeTheme: false,
    setChangeTheme: noop
  })
  const mutate = (value) => {
    requests.push(value)
    return { unwrap: () => Promise.resolve(role) }
  }
  const mocks = {
    react: {
      ...React,
      useState: (initial) => [
        typeof initial === 'string'
          ? (options.search ?? initial)
          : typeof initial === 'boolean'
            ? (options.openModal ?? initial)
            : initial,
        noop
      ]
    },
    'react-router-dom': {
      useNavigate: () => noop,
      useLocation: () => ({ state: { fromApp: true } }),
      useParams: () => ({ id: options.id ?? '1' }),
      useSearchParams: () => [new URLSearchParams(), noop],
      Navigate: () => null
    },
    'react-hook-form': {
      useForm: () => ({
        control: {},
        formState: { defaultValues: role, isDirty: true, isSubmitting: false },
        setError: noop,
        handleSubmit: (fn) => fn,
        reset: noop,
        getValues: () => ({ ...role })
      }),
      useWatch: () => ({ ...role, permissions: [] }),
      Controller: ({ render }) =>
        render({ field: { value: [], onChange: noop } })
    },
    antd: {
      theme: { useToken: () => ({ token: {} }) },
      Avatar: ({ children }) => h('span', null, children),
      Tag: ({ children }) => h('span', null, children),
      Button: ({ children, disabled }) => h('button', { disabled }, children),
      Input: ({ value, 'aria-label': label }) =>
        h('input', { value, 'aria-label': label, readOnly: true }),
      Popconfirm: ({ children }) => h('div', null, children),
      Divider: () => null,
      Segmented: () => null,
      Table: ({ rowSelection }) =>
        h('input', {
          type: 'checkbox',
          disabled: rowSelection.getCheckboxProps().disabled
        }),
      Result: ({ status, title, subTitle }) =>
        h('div', { className: `ant-result-${status}` }, title, subTitle),
      Alert: () => null,
      List: Object.assign(() => null, {
        Item: Object.assign(() => null, { Meta: () => null })
      }),
      Tooltip: () => null,
      Spin: () => null,
      message: {
        error: (value) => errors.push(value),
        success: noop
      }
    },
    '@ant-design/icons': new Proxy({}, { get: () => () => null }),
    'isp-ui-kit': {
      FormInput: ({ name, disabled }) => h('input', { name, disabled }),
      Column: () => null,
      EmptyData: () => null,
      NoData: () => h('p', null, 'Нет данных')
    },
    '@hooks/useRole': defaultModule(() => ({
      role: 'reader',
      hasPermission: (key) => granted.includes(key)
    })),
    '@hooks/useColumnsSearch': {
      useColumnSearch: () => ({ getColumnSearchProps: () => ({}) })
    },
    '@hooks/redux': {
      useAppSelector: () => ({ profile }),
      useAppDispatch: () => noop
    },
    '@hooks/useLogout': defaultModule(() => ({
      logoutUser: noop,
      isLoading: false
    })),
    '@stores/index': { Context },
    '@stores/redusers/ActionCreators': { fetchProfile: noop },
    '@hooks/useMobileWorkspace': { useMobileWorkspace: () => false },
    '@components/PageLayout/SecondaryActions': {
      SecondaryActions: ({ children }) => children
    },
    '@components/PageLayout': {
      __esModule: true,
      default: ({ children, title, context, actions }) =>
        h('div', null, title, context, actions, children),
      PageBackButton: ({ children }) => h('button', null, children),
      PageLoading: () => null,
      PageAccessDenied: ({ title }) =>
        h('div', { className: 'ant-result-403' }, title),
      PageHeader: ({ children, title, context, actions }) =>
        h('header', null, title, context, actions, children)
    },
    '@components/EditorActions': defaultModule(
      ({ compactSubmitText, submitText, disabled }) =>
        h('button', { disabled }, compactSubmitText || submitText)
    ),
    '@hooks/useUnsavedChanges': defaultModule(() => ({
      markSaved: noop,
      requestLeave: noop
    })),
    '@utils/formChanges': { hasRoleChanges: () => true },
    '@utils/apiErrorNotifications': { notifyApiError: noop },
    '@utils/deleteConfirmation': { irreversibleDelete: (fn) => fn },
    '@routes/routePaths': {
      routePaths: { home: '/', roles: '/roles', error: '/error' }
    },
    '@constants/form/validationRules': {
      ValidationRules: { required: 'Обязательно' }
    },
    '@utils/columnLayoutUtils': { setUrlValue: noop },
    '@utils/firstColumnUtils': { filterFirstColumnItems: (items) => items },
    '@components/ChangePasswordModal': defaultModule(() => null),
    '@components/DownloadCsvButton': defaultModule(() => null),
    '@widgets/AgreementModal': defaultModule((props) => {
      confirmation = props.onConfirm
      return null
    }),
    '@services/userService': defaultModule({
      useGetAllPermissionsQuery: () => {
        requests.push('catalog')
        return { data: [] }
      }
    }),
    '@services/roleService': defaultModule({
      useGetAllRolesQuery: () => ({ data: [role] }),
      useCreateRoleMutation: () => [mutate],
      useUpdateRoleMutation: () => [mutate],
      useRemoveRoleMutation: () => [mutate, { isLoading: false }]
    })
  }
  const aliases = {
    './permissionUtils': 'src/pages/ProfilePage/permissionUtils.tsx',
    '@ui/SaveButton': 'src/ui/SaveButton/index.tsx',
    '@components/RolesContent': 'src/components/RolesContent/index.tsx',
    '@type/roles.type': 'src/type/roles.type.ts'
  }
  const load = (file) => {
    const source = readFileSync(resolve(root, file), 'utf8')
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true
      }
    })
    const module = { exports: {} }
    runInNewContext(
      outputText,
      {
        module,
        exports: module.exports,
        URLSearchParams,
        require: (id) => {
          if (id.endsWith('.scss')) return {}
          if (Object.hasOwn(mocks, id)) return mocks[id]
          if (aliases[id]) return load(aliases[id])
          if (id === 'react/jsx-runtime') return require(id)
          throw new Error(`Unexpected dependency: ${id}`)
        }
      },
      { filename: file }
    )
    return module.exports
  }
  const paths = {
    profile: 'src/pages/ProfilePage/index.tsx',
    role: 'src/components/RolesContent/index.tsx',
    page: 'src/pages/RolesPage/index.tsx'
  }
  const Component = load(paths[screen]).default
  const html = renderToStaticMarkup(
    h(Component, {
      role,
      permissions: [],
      saveRole: (value) => {
        saves.push(value)
        return Promise.resolve(true)
      },
      immutable: options.immutable ?? false
    })
  )
  return {
    html,
    errors,
    saves,
    requests,
    confirm: (reason) => confirmation(reason)
  }
}
