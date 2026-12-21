import { MoreOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useId, useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'

import { useMobileWorkspace } from '@hooks/useMobileWorkspace'

export const SecondaryActions = ({ children }: { children: ReactNode }) => {
  const mobile = useMobileWorkspace()
  const [open, setOpen] = useState(false)
  const trigger = useRef<ComponentRef<typeof Button>>(null)
  const id = useId()
  if (!mobile) return <>{children}</>
  return (
    <div
      className="page-header__secondary"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <Button
        ref={trigger}
        aria-label="Другие действия"
        aria-expanded={open}
        aria-controls={id}
        icon={<MoreOutlined />}
        onClick={() => setOpen(!open)}
      />
      <div id={id} hidden={!open}>
        {children}
      </div>
    </div>
  )
}
