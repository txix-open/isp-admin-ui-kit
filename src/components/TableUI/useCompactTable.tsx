import { Button } from 'antd'
import { useState, useSyncExternalStore } from 'react'

import { useMobileWorkspace } from '@hooks/useMobileWorkspace'

const query = '(max-width: 1199px)'
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(query)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

export const useCompactTable = (mergeDetails = false) => {
  const mobile = useMobileWorkspace()
  const narrow = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
  const [fullView, setFullView] = useState(false)
  const compact = narrow && !fullView
  const toggle =
    narrow || mergeDetails ? (
      <Button data-table-view-toggle onClick={() => setFullView(!fullView)}>
        {fullView ? 'Компактный вид' : 'Полная таблица'}
      </Button>
    ) : null
  return { compact, tablet: compact && !mobile, fullView, toggle }
}
