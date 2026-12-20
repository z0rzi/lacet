export interface LaceColors {
  lace: string
  tips: string
  background: string
}

// The lace's strokes as SVG path data, each drawn from the end nearest the knot. The knot is at 0,0.
export interface LacePaths {
  rightLoop: string
  leftLoop: string
  shortEnd: string
  tail: string
  shortTip: string
  tailTip: string
}

// The lace in its own units, and its place in the square frame of the drawing: a point of the lace,
// times `scale`, from the knot. The frame is the canvas of an Android adaptive icon (108 dp) and of
// a splash icon (288 dp) alike.
export interface LaceGeometry {
  frame: number
  knotX: number
  knotY: number
  scale: number
  laceWidth: number
  tipWidth: number
  knotRadius: number
  paths: LacePaths
  colors: LaceColors
}
