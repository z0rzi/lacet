import { serial } from './adb'
import { lookAtApp } from './appSide'
import { PHONES_DIR, rememberPhone } from './phoneStore'
import { hostProcesses } from './processes'
import { phoneReservation, type Look } from './reservation'

// The reservation of a phone, as every toolkit run on this machine shares it.
export const reservationOf = <L extends Look>(phone: () => Promise<string>, look: () => Promise<L>) =>
  phoneReservation({ dir: PHONES_DIR, serial: phone, now: Date.now, look, processes: hostProcesses })

export async function pluggedPhone(): Promise<string> {
  const id = await serial()
  rememberPhone(id)
  return id
}

// The reservation of the phone plugged in, the one this run's commands are let in by.
export const thisPhone = reservationOf(pluggedPhone, lookAtApp)
