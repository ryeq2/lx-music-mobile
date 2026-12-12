import { DeviceEventEmitter } from 'react-native'
import { setNowPlayTime } from '@/core/player/progress'
import { isTV } from '@/utils/tv'
import { getDuration, getPosition, setCurrentTime } from '@/plugins/player'

let initialized = false
export const initTVPlaybackKeys = () => {
  if (!isTV || initialized) return
  initialized = true
  let queue = Promise.resolve()
  DeviceEventEmitter.addListener('LXTVSeek', (delta: number) => {
    queue = queue.then(async() => {
      if (!Number.isFinite(delta)) return
      const [duration, current] = await Promise.all([getDuration(), getPosition()])
      if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(current)) return
      const target = Math.max(0, Math.min(duration, current + delta))
      await setCurrentTime(target)
      setNowPlayTime(target)
    }).catch(() => {})
  })
}
