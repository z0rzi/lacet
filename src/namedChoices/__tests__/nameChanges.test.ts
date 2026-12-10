import { listedNames } from '../nameChanges'

test('lists each name with the number of activities it is on', () => {
  expect(
    listedNames([
      { id: 1, name: 'Ana', activityStarts: [10, 20] },
      { id: 2, name: 'Ben', activityStarts: [] },
    ]),
  ).toEqual([
    { id: 1, name: 'Ana', count: 2 },
    { id: 2, name: 'Ben', count: 0 },
  ])
})
