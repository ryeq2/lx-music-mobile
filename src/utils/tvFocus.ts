import { useEffect, useState, type RefObject } from 'react'
import { DeviceEventEmitter, NativeModules, findNodeHandle, type View } from 'react-native'
import { isTV } from './tv'

let currentTarget = -1
const listeners = new Set<(target: number) => void>()
let subscription: ReturnType<typeof DeviceEventEmitter.addListener> | undefined

// Vanilla RN 0.73 does not forward Android View focus reliably to JS.
// Listen to the Activity focus observer instead of requiring react-native-tvos.
export const useTVFocused = (ref: RefObject<View>) => {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!isTV) return
    const update = (target: number) => {
      setFocused(ref.current != null && findNodeHandle(ref.current) === target)
    }
    if (!subscription) {
      subscription = DeviceEventEmitter.addListener('LXTVFocus', ({ target }: { target: number }) => {
        currentTarget = target
        for (const listener of listeners) listener(target)
      })
    }
    listeners.add(update)
    update(currentTarget)
    NativeModules.LXTV?.requestFocusSnapshot?.()
    return () => {
      listeners.delete(update)
      if (!listeners.size) {
        subscription?.remove()
        subscription = undefined
        currentTarget = -1
      }
    }
  }, [ref])
  return focused
}
