export interface VariableEditorHeaderPropsType {
  formId: string
  onCancel: () => void
  title: string
  isNewVariable: boolean
  isLoading: boolean
  isDirty: boolean
  isEditPermission: boolean
}
