import { isTV } from '@/utils/tv'
import { forwardRef, useRef, useCallback, type ElementRef } from 'react'
import { useTVFocused } from '@/utils/tvFocus'
import {
  StyleSheet, View,
  Pressable as NativePressable,
  TouchableOpacity as NativeTouchableOpacity,
  TouchableHighlight as NativeTouchableHighlight,
  type PressableProps, type TouchableOpacityProps, type TouchableHighlightProps,
} from 'react-native'

const styles = StyleSheet.create({
  ring: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 3,
    borderColor: '#58e5ff',
    borderRadius: 6,
    backgroundColor: 'rgba(88,229,255,0.12)',
  },
})

const FocusRing = ({ visible }: { visible: boolean }) => visible
  ? <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={styles.ring} />
  : null

export const Pressable = forwardRef<View, PressableProps>((props, ref) => {
  const hostRef = useRef<View>(null)
  const focused = useTVFocused(hostRef)
  const attachRef = useCallback((node: View | null) => {
    (hostRef as React.MutableRefObject<View | null>).current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }, [ref])
  if (!isTV) return <NativePressable {...props} ref={attachRef} />
  const { children, onFocus, onBlur, disabled, focusable, ...rest } = props
  return (
    <NativePressable
      {...rest}
      ref={attachRef}
      disabled={disabled}
      focusable={!disabled && focusable !== false}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {state => <>
        {typeof children === 'function' ? children(state) : children}
        <FocusRing visible={focused && !disabled} />
      </>}
    </NativePressable>
  )
})
Pressable.displayName = 'TVPressable'

// RN 0.73 TouchableOpacity/Highlight deliberately drop onFocus/onBlur from
// their host view. Use Pressable on TV, not callbacks on those native wrappers.
// Non-TV mode keeps the original components and their touch behaviour.
export const TouchableOpacity = forwardRef<ElementRef<typeof NativeTouchableOpacity>, TouchableOpacityProps>((props, ref) => {
  if (!isTV) return <NativeTouchableOpacity {...props} ref={ref} />
  const { activeOpacity = 0.2, style, delayPressIn, delayPressOut, ...rest } = props
  return <Pressable
    {...rest}
    ref={ref as React.ForwardedRef<View>}
    unstable_pressDelay={delayPressIn}
    style={({ pressed }) => [style, pressed ? { opacity: activeOpacity } : null]}
  />
})
TouchableOpacity.displayName = 'TVTouchableOpacity'

export const TouchableHighlight = forwardRef<ElementRef<typeof NativeTouchableHighlight>, TouchableHighlightProps>((props, ref) => {
  if (!isTV) return <NativeTouchableHighlight {...props} ref={ref} />
  const { activeOpacity = 0.85, underlayColor = '#23485a', style,
    delayPressIn, delayPressOut, onShowUnderlay, onHideUnderlay, onPressIn, onPressOut, ...rest } = props
  return <Pressable
    {...rest}
    ref={ref as React.ForwardedRef<View>}
    unstable_pressDelay={delayPressIn}
    onPressIn={event => { onShowUnderlay?.(); onPressIn?.(event) }}
    onPressOut={event => { onHideUnderlay?.(); onPressOut?.(event) }}
    style={({ pressed }) => [style, pressed ? { opacity: activeOpacity, backgroundColor: underlayColor } : null]}
  />
})
TouchableHighlight.displayName = 'TVTouchableHighlight'
