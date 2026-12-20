import type { LaceGeometry, LacePaths } from './types'

export interface LaceStroke {
  name: keyof LacePaths
  path: string
  width: number
  ink: 'lace' | 'tips'
}

// The lace's strokes in the order they are drawn: the tips go under the ends of the lace.
export function laceStrokes({ paths, laceWidth, tipWidth }: LaceGeometry): LaceStroke[] {
  return [
    ...(['shortTip', 'tailTip'] as const).map((name): LaceStroke => ({ name, path: paths[name], width: tipWidth, ink: 'tips' })),
    ...(['rightLoop', 'leftLoop', 'shortEnd', 'tail'] as const).map((name): LaceStroke => ({ name, path: paths[name], width: laceWidth, ink: 'lace' })),
  ]
}
