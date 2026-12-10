import { ReactNode } from 'react'

export const highlightPermission = (
  permission: string,
  permissionQuery: string
) => {
  if (!permissionQuery) return permission

  const parts: ReactNode[] = []
  const normalizedPermission = permission.toLowerCase()
  let start = 0
  let match = normalizedPermission.indexOf(permissionQuery)

  while (match !== -1) {
    parts.push(permission.slice(start, match))
    const end = match + permissionQuery.length
    parts.push(
      <mark key={match} className="profile-page__search-match">
        {permission.slice(match, end)}
      </mark>
    )
    start = end
    match = normalizedPermission.indexOf(permissionQuery, start)
  }

  parts.push(permission.slice(start))
  return parts
}
