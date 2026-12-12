import { useEffect, useRef, useState } from 'react'
import { AppState, NativeModules, View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import qr from '@/vendor/qrcode'

export default () => {
  const dialog = useRef<DialogType>(null)
  const [url, setUrl] = useState('')
  const [matrix, setMatrix] = useState<boolean[][]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    if (!url) return
    const timer = setTimeout(() => { stop(); setError('访问口令已过期，请关闭后重新开启') }, 900000)
    return () => { clearTimeout(timer) }
  }, [url])
  const stop = () => { NativeModules.LXTVLan?.stop(); setUrl(''); setMatrix([]) }
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') stop() })
    return () => { sub.remove(); NativeModules.LXTVLan?.stop() }
  }, [])
  const start = async() => {
    setError('正在启动局域网管理…')
    dialog.current?.setVisible(true)
    try {
      if (!NativeModules.LXTVLan) throw new Error('此安装包不包含局域网管理模块')
      const result: { url: string } = await NativeModules.LXTVLan.start()
      const code = qr(0, 'M')
      code.addData(result.url); code.make()
      setMatrix(Array.from({ length: code.getModuleCount() }, (_, row) => Array.from({ length: code.getModuleCount() }, (_, col) => code.isDark(row, col)))); setUrl(result.url); setError('')
    } catch (e: any) { setError(e.message ?? '启动失败') }
  }
  return <>
    <Button style={{ flex: 1, padding: 10, alignItems: 'center', backgroundColor: '#14566b', borderRadius: 4, marginRight: 10 }} onPress={() => { void start() }}><Text size={13} color="#ffffff">局域网管理</Text></Button>
    <Dialog ref={dialog} title="扫码管理自定义源" onHide={stop} bgHide={false}>
      <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 20 }}>
        {matrix.length ? <View accessible={false} style={{ width: 208, height: 208, backgroundColor: '#ffffff', padding: 16, flexShrink: 0 }}>
          {matrix.flatMap((row, y) => row.map((dark, x) => dark ? <View key={`${y}-${x}`} style={{ position: 'absolute', backgroundColor: '#000000', left: 16 + x * (176 / matrix.length), top: 16 + y * (176 / matrix.length), width: 176 / matrix.length + 0.1, height: 176 / matrix.length + 0.1 }} /> : null))}
        </View> : null}
        <View style={{ flexShrink: 1, maxWidth: 430 }}>
          <Text size={15}>{error || '手机/电脑与电视连接同一局域网，扫码后上传、查看、启用或删除源。'}</Text>
          {url ? <Text size={12} selectable style={{ marginVertical: 12 }}>{url}</Text> : null}
          <Text size={12}>关闭此窗口、离开应用或 15 分钟后服务停止。仅上传你信任的源文件。</Text>
          <Button style={{ padding: 12, marginTop: 16, backgroundColor: '#14566b' }} onPress={() => { stop(); dialog.current?.setVisible(false) }}><Text color="#ffffff">关闭局域网管理</Text></Button>
        </View>
      </View>
    </Dialog>
  </>
}
