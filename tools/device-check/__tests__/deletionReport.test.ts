import { deletionReport } from '../deletionReport'

describe('deletionReport', () => {
  const said = { deleted: 'deleted', failed: 'could not delete:' }

  it('counts what was deleted and names it, complete when nothing is left', () => {
    expect(deletionReport(['a', 'b'], [], said)).toEqual({ report: 'deleted 2: a, b', complete: true })
    expect(deletionReport([], [], said)).toEqual({ report: 'deleted 0', complete: true })
  })

  it('names, indented under its heading, each thing it could not delete', () => {
    expect(deletionReport(['a'], ['b: busy', 'c: gone'], said)).toEqual({ report: 'deleted 1: a\ncould not delete:\n  b: busy\n  c: gone', complete: false })
  })
})
