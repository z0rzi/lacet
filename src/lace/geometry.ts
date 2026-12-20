// Made from assets/lace/lace-icon.svg by `npm run lace`: change the drawing, then run it.
import type { LaceGeometry } from './types'

export const LACE: LaceGeometry = {
  frame: 1024,
  knotX: 512,
  knotY: 400.038,
  scale: 0.7836,
  laceWidth: 52,
  tipWidth: 41.6,
  knotRadius: 33.8,
  paths: {
    rightLoop: 'M0,0 C40.0,-70.0 150.0,-150.0 200.0,-92.0 C246.0,-38.0 110.0,14.0 0.0,0.0',
    leftLoop: 'M0,0 C-40.0,-70.0 -150.0,-150.0 -200.0,-92.0 C-246.0,-38.0 -110.0,14.0 -0.0,0.0',
    shortEnd: 'M0,0 Q-56,36 -120,80',
    tail: 'M0,0 L116.9,82.9 A43,43 0 0 1 94.4,160.9 L-86.4,171.1 A43,43 0 0 0 -86.4,256.9 L94.4,267.1 A43,43 0 0 1 94.4,352.9 L-86.4,363.1 A43,43 0 0 0 -87.1,448.9 L110.0,463.0',
    shortTip: 'M-120,80 L-186.4,125.7',
    tailTip: 'M110.0,463.0 L189.8,468.7',
  },
  colors: {
    lace: '#E2572A',
    tips: '#2E3A2F',
    background: '#F7EEDB',
  },
}
