import { DeviceEventEmitter, NativeModules } from 'react-native'
import { isTV } from '@/utils/tv'
import { importUserApi, removeUserApi } from './userApi'
import { state } from '@/store/userApi'
import { setApiSource } from './apiSource'
import settingState from '@/store/setting/state'

let initialized = false
export const initLanManager = () => {
  if (initialized || !isTV || !NativeModules.LXTVLan) return
  initialized = true
  // Serialize persistence operations to prevent parallel browser requests racing.
  let queue = Promise.resolve()
  DeviceEventEmitter.addListener('LXTVLanRequest', (event: { id: string, action: string, body: string }) => {
    queue = queue.then(async() => {
      try {
        const input = JSON.parse(event.body) as { script?: string, id?: string }
        if (event.action === 'import') {
          if (state.list.length >= 20) throw new Error('最多管理 20 个自定义源')
          if (typeof input.script !== 'string' || !input.script.trim()) throw new Error('请选择或粘贴 JS 源文件')
          await importUserApi(input.script.replace(/^\uFEFF/, ''))
        } else if (event.action === 'select' || event.action === 'delete') {
          const source = state.list.find(s => s.id === input.id)
          if (!source) throw new Error('源不存在，请刷新列表')
          if (event.action === 'select') setApiSource(source.id)
          else {
            const active = source.id === settingState.setting['common.apiSource']
            await removeUserApi([source.id])
            if (active) setApiSource(state.list[0]?.id ?? '')
          }
        } else if (event.action !== 'list') throw new Error('不支持的操作')
        NativeModules.LXTVLan.respond(event.id, JSON.stringify({
          ok: true, active: settingState.setting['common.apiSource'],
          sources: state.list.map(({ id, name, author, version, description }) => ({ id, name, author, version, description })),
        }))
      } catch (e: any) {
        NativeModules.LXTVLan.respond(event.id, JSON.stringify({ error: e.message ?? '操作失败' }))
      }
    }).catch(() => {})
  })
}
