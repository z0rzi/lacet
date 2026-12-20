import { activitiesRepository, type Activity } from '../../../data/activities'
import { logEvent } from '../../../log'
import type { Sport } from '../../../sport/sport'
import { useActivitiesStore } from '../../../store/activitiesStore'
import { useCurveStore } from '../../curveStore'
import { overviewRow } from './savedActivities'

// Drives the curve store over the repositories and the log its test file mocks.

const repo = jest.mocked(activitiesRepository)

export const logged = (level: string) => jest.mocked(logEvent).mock.calls.filter((call) => call[0] === level)

export const saveHistory = (activities: Activity[]) => {
  repo.listOverviewRows.mockImplementation(async () => activities.map(overviewRow))
  repo.getActivity.mockImplementation(async (id) => activities.find((a) => a.id === id) ?? null)
}

// Each read of the list waits to be answered with the activities saved at that moment.
export const holdReads = () => {
  const answers: ((activities: Activity[]) => void)[] = []
  repo.listOverviewRows.mockImplementation(
    () => new Promise((resolve) => answers.push((activities) => resolve(activities.map(overviewRow)))),
  )
  return answers
}

export const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

export const changeActivities = () => useActivitiesStore.setState((s) => ({ version: s.version + 1 }))

// What a screen does: it shows a sport's times, with a company or none, until it goes.
let shown: (() => void)[] = []
export const show = (sport: Sport, company: string[] = []) => {
  const hide = useCurveStore.getState().watch(sport, company)
  shown.push(hide)
  return () => {
    shown = shown.filter((other) => other !== hide)
    hide()
  }
}

// Every curve is to be read again: none is held, and no earlier test read at this version.
export const forgetCurves = () => {
  changeActivities()
  useCurveStore.setState({ curves: {}, companionCurves: {} })
}

export const hideAll = async () => {
  shown.forEach((hide) => hide())
  shown = []
  await settle()
}
