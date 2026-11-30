import EditorActions from '@components/EditorActions'
import { PageBackButton, PageHeader } from '@components/PageLayout'

import { VariableEditorHeaderPropsType } from './variable-editor-header.type'

const VariableEditorHeader = ({
  formId,
  onCancel,
  title,
  isNewVariable,
  isLoading,
  isDirty,
  isEditPermission
}: VariableEditorHeaderPropsType) => {
  const operation = isNewVariable
    ? 'Создание переменной'
    : isEditPermission
      ? 'Редактирование переменной'
      : 'Просмотр переменной'

  return (
    <PageHeader
      className="variable-editor-header"
      title={title}
      context={operation}
      focusOnMount
      back={
        <PageBackButton
          data-testid="variable-editor-header__back-btn"
          disabled={isLoading}
          onClick={onCancel}
        >
          К переменным
        </PageBackButton>
      }
      actions={
        isEditPermission && (
          <EditorActions
            testId="variable-editor-header__save-btn"
            formId={formId}
            submitText={
              isNewVariable ? 'Создать переменную' : 'Сохранить изменения'
            }
            compactSubmitText={isNewVariable ? 'Создать' : 'Сохранить'}
            disabled={!isDirty}
            busy={isLoading}
            onCancel={onCancel}
          />
        )
      }
    />
  )
}

export default VariableEditorHeader
