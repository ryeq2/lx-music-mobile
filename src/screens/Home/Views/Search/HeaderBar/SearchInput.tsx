import TVSearchInput from '@/components/tv/TVSearchInput'
import { isTV } from '@/utils/tv'
import { View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useCallback, useRef, forwardRef, useImperativeHandle, useState } from 'react'
// import { StyleSheet } from 'react-native'
import Input, { type InputType, type InputProps } from '@/components/common/Input'

export interface SearchInputProps {
  onChangeText: (text: string) => void
  onSubmit: (text: string) => void
  onBlur: () => void
  onTouchStart: () => void
}

export interface SearchInputType {
  setText: (text: string) => void
  // getText: () => string
  focus: () => void
  blur: () => void
}

const MobileSearchInput = forwardRef<SearchInputType, SearchInputProps>(({ onChangeText, onSubmit, onBlur, onTouchStart }, ref) => {
  // const theme = useTheme()
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(false)
  const inputRef = useRef<InputType>(null)

  useImperativeHandle(ref, () => ({
    // getText() {
    //   return text.trim()
    // },
    setText(text) {
      setText(text)
    },
    focus() {
      setEditing(true)
      setTimeout(() => inputRef.current?.focus(), 100)
    },
    blur() {
      inputRef.current?.blur()
    },
  }))

  const handleChangeText = (text: string) => {
    setText(text)
    onChangeText(text.trim())
  }

  const handleClearText = useCallback(() => {
    setText('')
    onChangeText('')
    onSubmit('')
  }, [onChangeText, onSubmit])

  const handleSubmit = useCallback<NonNullable<InputProps['onSubmitEditing']>>(({ nativeEvent: { text } }) => {
    onSubmit(text)
    if (isTV) setEditing(false)
  }, [onSubmit])

  if (isTV && !editing) return <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
    <Button accessibilityLabel="搜索输入框，按确认键输入" style={{ flex: 1, minHeight: 34, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: '#58a6b8', borderRadius: 4 }} onPress={() => { setEditing(true); onTouchStart(); setTimeout(() => inputRef.current?.focus(), 120) }}>
      <Text size={14} numberOfLines={1}>{text || '搜索歌曲 / 歌手 · 按确认键输入'}</Text>
    </Button>
    <Button style={{ padding: 8 }} onPress={() => onSubmit(text.trim())}><Text>搜索</Text></Button>
  </View>
  return (
    <Input
      ref={inputRef}
      placeholder="Search for something..."
      value={text}
      onChangeText={handleChangeText}
      // style={{ ...styles.input, backgroundColor: theme['c-primary-input-background'] }}
      autoFocus={isTV}
      returnKeyType="search"
      onBlur={() => { onBlur(); if (isTV) setEditing(false) }}
      onSubmitEditing={handleSubmit}
      onClearText={handleClearText}
      onTouchStart={onTouchStart}
      clearBtn
    />
  )
})

export default forwardRef<SearchInputType, SearchInputProps>((props, ref) => isTV ? <TVSearchInput {...props} ref={ref} /> : <MobileSearchInput {...props} ref={ref} />)
