import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { BackHandler, Keyboard, NativeModules, findNodeHandle, ScrollView, View, useWindowDimensions } from 'react-native'
import { Pressable as KeyButton } from './Focusable'
import Modal, { type ModalType } from '@/components/common/Modal'
import Input, { type InputType } from '@/components/common/Input'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import musicSdk from '@/utils/musicSdk'
import searchState from '@/store/search/state'
import { getSearchHistory, setSearchText } from '@/core/search/search'
import { getLocalSuggestions } from '@/utils/tvSearchSuggestions'
import type { SearchInputProps, SearchInputType } from '@/screens/Home/Views/Search/HeaderBar/SearchInput'

const rows = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ01', '2345678', '9.-&/\' ']
export default forwardRef<SearchInputType, SearchInputProps>(({ onChangeText, onSubmit, onBlur }, ref) => {
  const theme = useTheme()
  const { height } = useWindowDimensions()
  const [text, setText] = useState('')
  const [visible, setVisible] = useState(false)
  const [system, setSystem] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [remote, setRemote] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [queryMore, setQueryMore] = useState(0)
  const modal = useRef<ModalType>(null)
  const input = useRef<InputType>(null)
  const keyRefs = useRef<Array<Array<View | null>>>([])
  const suggestionRefs = useRef<Array<View | null>>([])
  const initialFocus = useRef(false)
  const singleClick = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastClick = useRef(0)
  const generation = useRef(0)
  const keyHeight = Math.min(40, Math.max(24, (height - 160) / 7))
  const close = () => { if (singleClick.current) clearTimeout(singleClick.current); lastClick.current = 0; Keyboard.dismiss(); modal.current?.setVisible(false); setVisible(false); setSystem(false); onBlur() }
  const open = (useSystem: boolean) => {
    initialFocus.current = !useSystem; setSystem(useSystem); setVisible(true); modal.current?.setVisible(true)
    void getSearchHistory().then(list => setHistory([...list])).catch(() => {})
    if (useSystem) setTimeout(() => input.current?.focus(), 350)
  }
  const activate = () => {
    const now = Date.now()
    if (singleClick.current) clearTimeout(singleClick.current)
    if (now - lastClick.current < 350) { lastClick.current = 0; open(true) }
    else { lastClick.current = now; singleClick.current = setTimeout(() => { singleClick.current = null; open(false) }, 350) }
  }
  useEffect(() => () => { if (singleClick.current) clearTimeout(singleClick.current) }, [])
  useImperativeHandle(ref, () => ({ setText, focus: () => open(false), blur: () => { input.current?.blur() } }))
  const change = (value: string) => { setText(value); setSearchText(value); onChangeText(value.trim()) }
  const submit = (value: string) => {
    const word = value.trim()
    if (!word) return
    if (singleClick.current) clearTimeout(singleClick.current)
    change(word); close(); onSubmit(word)
  }
  useEffect(() => {
    const id = ++generation.current
    setRemote([])
    if (!visible || !text.trim()) { setStatus(''); return }
    setStatus('正在获取联想…')
    const deadline = setTimeout(() => { if (generation.current === id) setStatus('在线联想较慢，可继续输入或直接搜索') }, 7000)
    const timer = setTimeout(() => {
      void musicSdk[searchState.temp_source].tipSearch.search(text.trim()).then((list: string[]) => {
        if (generation.current !== id) return
        clearTimeout(deadline)
        setRemote([...new Set(list.filter(x => typeof x === 'string' && x.trim()))].slice(0, 40)); setStatus('')
      }).catch(() => { clearTimeout(deadline); if (generation.current === id) setStatus('在线联想暂不可用，仍可选首字母匹配或直接搜索') })
    }, 300)
    return () => { clearTimeout(timer); clearTimeout(deadline); generation.current++ }
  }, [text, visible, queryMore])
  useEffect(() => {
    if (!visible) return
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      if (system) { Keyboard.dismiss(); setSystem(false) } else close()
      return true
    })
    return () => s.remove()
  }, [visible, system])
  const suggestions = [...new Set([...getLocalSuggestions(text, history, remote), ...remote])].slice(0, 40)
  useEffect(() => {
    if (!visible || system) return
    const timer = setTimeout(() => {
      const keys = keyRefs.current.map(row => row.map(v => v ? findNodeHandle(v) : null).filter((tag): tag is number => tag != null))
      const candidates = suggestionRefs.current.slice(0, suggestions.length).map(v => v ? findNodeHandle(v) : null).filter((tag): tag is number => tag != null)
      NativeModules.LXTV?.wireKeyboard(keys, candidates, initialFocus.current)
      initialFocus.current = false
    }, 260)
    return () => { clearTimeout(timer) }
  }, [visible, system, suggestions.join('\n')])
  const buttonStyle = { backgroundColor: theme['c-button-background'], borderRadius: 5, justifyContent: 'center' as const, alignItems: 'center' as const, minHeight: keyHeight }
  const makeEntry = () => <Button accessibilityLabel="搜索框：单击内置键盘，双击系统键盘" style={{ flex: 1, minHeight: 34, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: '#58a6b8', borderRadius: 5 }} onPress={activate}>
    <Text size={14} numberOfLines={1}>{text || '歌名 / 歌手首字母 · 单击输入，双击系统键盘'}</Text>
  </Button>
  return <>
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>{makeEntry()}<Button style={{ padding: 8 }} onPress={() => submit(text)}><Text>搜索</Text></Button></View>
    <Modal ref={modal} bgHide={false} onRequestClose={() => { if (system) { Keyboard.dismiss(); setSystem(false) } else close() }} onHide={() => { setVisible(false); setSystem(false); Keyboard.dismiss() }}>
      <View style={{ flex: 1, backgroundColor: theme['c-content-background'], padding: 16 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 10 }}>
          <Text size={18}>电视搜索</Text>
          {system ? <Input ref={input} value={text} onChangeText={change} autoFocus returnKeyType="search" onSubmitEditing={() => submit(text)} placeholder="输入歌名或歌手" /> : makeEntry()}
          <Button style={{ ...buttonStyle, paddingHorizontal: 12 }} onPress={() => { if (system) { Keyboard.dismiss(); setSystem(false) } else open(true) }}><Text size={13}>{system ? '内置键盘' : '系统键盘'}</Text></Button>
          <Button style={{ ...buttonStyle, paddingHorizontal: 12 }} onPress={close}><Text size={13}>完成 / 返回</Text></Button>
        </View>
        <View style={{ flex: 1, flexDirection: 'row', gap: 16 }}>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="always">
            <Text size={12} style={{ marginBottom: 8 }}>方向键选字母，确认键输入；例如 ZJL → 周杰伦，QT → 晴天</Text>
            {rows.map((row, y) => <View key={y} style={{ flexDirection: 'row', gap: 5, marginBottom: 5 }}>
              {[...row].map((letter, x) => <KeyButton ref={v => { keyRefs.current[y] ??= []; keyRefs.current[y][x] = v }} key={x} style={{ ...buttonStyle, flex: 1 }} onPress={() => change(text + letter.toLowerCase())}><Text size={16}>{letter === ' ' ? '空格' : letter}</Text></KeyButton>)}
            </View>)}
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Button style={{ ...buttonStyle, flex: 1 }} onPress={() => change([...text].slice(0, -1).join(''))}><Text>退格</Text></Button>
              <Button style={{ ...buttonStyle, flex: 1 }} onPress={() => change('')}><Text>清空</Text></Button>
              <Button style={{ ...buttonStyle, flex: 1, backgroundColor: '#14566b' }} onPress={() => submit(text)}><Text color="#ffffff">搜索</Text></Button>
            </View>
          </ScrollView>
          <View style={{ flex: 1, borderWidth: 1, borderColor: '#58a6b8', borderRadius: 6, padding: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}><Text size={15}>首字母匹配 · 搜索联想</Text><Button style={{ padding: 5 }} onPress={() => setQueryMore(v => v + 1)}><Text size={12}>刷新</Text></Button></View>
            <Text size={11}>{status || (text ? '选择词条直接搜索；原下拉建议已合并到此处' : '搜索历史与常用歌名 / 歌手')}</Text>
            <ScrollView style={{ flex: 1, marginTop: 6 }} keyboardShouldPersistTaps="always">
              {suggestions.map((word, i) => <KeyButton ref={v => { suggestionRefs.current[i] = v }} key={word} style={{ ...buttonStyle, paddingHorizontal: 10, marginBottom: 5, alignItems: 'flex-start' }} onPress={() => submit(word)}><Text size={14} numberOfLines={1}>{word}</Text></KeyButton>)}
              {!suggestions.length ? <Text size={12}>暂无联想词，可继续输入或直接搜索</Text> : null}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  </>
})
