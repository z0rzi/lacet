import { Alert } from 'react-native'
import { errorClass, logEvent } from '../log'

// A recording action that threw: logged by its error's class, and the user asked to try again.
export function actionThrew(logMessage: string, alertTitle: string, error: unknown, detail: Record<string, unknown> = {}): void {
  logEvent('error', 'error', logMessage, { ...detail, errorClass: errorClass(error) })
  Alert.alert(alertTitle, 'Something went wrong. Please try again.')
}
