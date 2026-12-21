import { Fragment, type ReactNode } from 'react'

// Stands in for the sortable library's list: its rows in order, and the props a test drops one through.
export function PlainSortable({ data, renderItem }: {
  data: string[]
  renderItem: (row: { item: string; index: number }) => ReactNode
  onDragEnd: (dropped: { key: string; fromIndex: number; toIndex: number; data: string[] }) => void
}) {
  return data.map((item, index) => <Fragment key={item}>{renderItem({ item, index })}</Fragment>)
}
