import { Button } from 'antd'
import type { ReactNode } from 'react'

import './editor-actions.scss'

interface EditorActionsProps {
  formId: string
  submitText: string
  compactSubmitText?: string
  disabled: boolean
  busy: boolean
  onCancel: () => void
  footer?: boolean
  icon?: ReactNode
  testId?: string
}

/** One action layout for full-page editors; the footer stays outside the scrolling form. */
const EditorActions = ({
  formId,
  submitText,
  compactSubmitText = 'Сохранить',
  disabled,
  busy,
  onCancel,
  footer = false,
  icon,
  testId
}: EditorActionsProps) => (
  <div
    className={`editor-actions editor-actions--${footer ? 'footer' : 'header'}`}
  >
    {footer && (
      <Button onClick={onCancel} disabled={busy}>
        Отмена
      </Button>
    )}
    <Button
      type="primary"
      htmlType="submit"
      form={formId}
      disabled={disabled || busy}
      loading={busy}
      icon={footer ? undefined : icon}
      aria-label={submitText}
      data-cy={testId}
      data-testid={testId}
    >
      <span className="editor-actions__full-label">{submitText}</span>
      <span className="editor-actions__compact-label" aria-hidden>
        {compactSubmitText}
      </span>
    </Button>
  </div>
)

export default EditorActions
