import { checkTail, ffprobeArgs, parseVideoStats, recordingStarted, scrcpyArgs, stepStart, videoReport } from '../videoPlan'

describe('scrcpyArgs', () => {
  it('records the serial given to the file named, with no window, audio or control, at 60 fps at most', () => {
    expect(scrcpyArgs('SWWC4HEIYHZPQWZX', '/evidence/03-flick.mp4')).toEqual([
      '--serial=SWWC4HEIYHZPQWZX',
      '--no-window',
      '--no-audio',
      '--no-control',
      '--max-fps=60',
      '--record=/evidence/03-flick.mp4',
    ])
  })
})

describe('recordingStarted', () => {
  it('reads the line scrcpy prints once it records', () => {
    expect(recordingStarted('INFO: ADB device found:\nINFO: Recording started to mp4 file: /e/03-flick.mp4\n')).toBe(true)
  })

  it('is false before it', () => {
    expect(recordingStarted('INFO: ADB device found:\n')).toBe(false)
  })
})

describe('checkTail', () => {
  it.each([0, 1000, 10_000])('takes %i ms', (ms) => {
    expect(() => checkTail(ms)).not.toThrow()
  })

  it.each([-1, 10_001, 0.5])('refuses %s ms', (ms) => {
    expect(() => checkTail(ms)).toThrow('--tail must be a whole number of milliseconds from 0 to 10000')
  })
})

describe('stepStart', () => {
  it("gives a step's start in seconds from the recording's", () => {
    expect(stepStart(1_000, 3_456)).toBe('+2.46 s')
  })
})

describe('ffprobeArgs', () => {
  it("counts the video stream's frames and reads the file's length", () => {
    expect(ffprobeArgs('/e/03-flick.mp4')).toEqual([
      '-v', 'error', '-count_frames', '-select_streams', 'v',
      '-show_entries', 'stream=nb_read_frames:format=duration', '-of', 'default=nw=1:nk=1', '/e/03-flick.mp4',
    ])
  })
})

describe('parseVideoStats', () => {
  it("reads ffprobe's frame count and length", () => {
    expect(parseVideoStats('779\n13.690000\n')).toEqual({ frames: 779, ms: 13_690 })
  })

  it('is null for output it cannot read', () => {
    expect(parseVideoStats('N/A\n13.69\n')).toBeNull()
    expect(parseVideoStats('')).toBeNull()
  })
})

describe('videoReport', () => {
  it("gives the video's path, frames and length", () => {
    expect(videoReport('/e/03-flick.mp4', { frames: 779, ms: 13_690 })).toBe(
      'video: /e/03-flick.mp4 (779 frames over 13.69 s; a frame only when the screen changed)',
    )
  })

  it('says why the frames and length are missing', () => {
    expect(videoReport('/e/03-flick.mp4', { failure: 'spawnSync ffprobe ENOENT' })).toBe(
      'video: /e/03-flick.mp4 (no frame count or length: spawnSync ffprobe ENOENT)',
    )
  })
})
