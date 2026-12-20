import { hostProcesses, isRunning, startOf } from '../processes'

describe('startOf', () => {
  const stat = (name: string, state: string) =>
    `332965 (${name}) ${state} 332677 332965 332648 34834 332965 4194304 266106 8816560 4125 44039 4646 551 99202 8968 20 0 16 0 24228646 40618840064 50395`

  it('reads the start, whatever the name of the program holds', () => {
    expect(startOf(stat('claude', 'S'))).toBe('24228646')
    expect(startOf(stat('a) R 1 (b', 'R'))).toBe('24228646')
  })

  it('finds no process in one that ended and waits for its parent to read it', () => {
    expect(startOf(stat('node', 'Z'))).toBeNull()
  })
})

describe('the processes of this machine', () => {
  it('hold this one, and not one of its id that started at another time', () => {
    const self = hostProcesses.self()
    expect(self.pid).toBe(process.pid)
    expect(isRunning(hostProcesses, self)).toBe(true)
    expect(isRunning(hostProcesses, { ...self, started: '1' })).toBe(false)
  })

  it('hold none by an id the system never gives', () => {
    expect(hostProcesses.started(2 ** 30)).toBeNull()
  })
})
