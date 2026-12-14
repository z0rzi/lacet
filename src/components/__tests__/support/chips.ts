import type { ReactTestInstance, ReactTestRenderer } from 'react-test-renderer'

// The chips of the row a field's name gives, as the components that render them.
export function chips(root: ReactTestRenderer, field: string): ReactTestInstance[] {
  return root.root.findAll(
    (node) => typeof node.type !== 'string' && String(node.props.accessibilityLabel).startsWith(`${field} `) && node.props.onPress !== undefined,
    { deep: false },
  )
}

export function selectedChips(root: ReactTestRenderer, field: string): string[] {
  return chips(root, field).filter((chip) => chip.props.accessibilityState.selected).map((chip) => chip.props.accessibilityLabel)
}
