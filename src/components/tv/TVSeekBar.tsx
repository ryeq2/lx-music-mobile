import { View } from 'react-native'
import { Pressable } from './Focusable'
import Text from '@/components/common/Text'
import { useProgress } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { togglePlay } from '@/core/player/player'
export default () => {
  const theme = useTheme()
  const { progress, maxPlayTime, nowPlayTimeStr, maxPlayTimeStr } = useProgress()
  const ratio = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0
  return <Pressable nativeID="tv-seek" accessibilityRole="adjustable" accessibilityLabel="播放进度，左右快退快进10秒，长按30秒，确认播放暂停，上下离开" disabled={!maxPlayTime} onPress={togglePlay} style={{ minHeight: 34, justifyContent: 'center', padding: 6, borderRadius: 4, minWidth: 160 }}>
    <View style={{ height: 5, backgroundColor: theme['c-primary-light-300-alpha-800'], borderRadius: 3 }}>
      <View style={{ height: 5, width: `${ratio * 100}%`, backgroundColor: theme['c-primary'] }} />
    </View>
    <Text size={10} style={{ marginTop: 3 }}>{nowPlayTimeStr} / {maxPlayTimeStr}  ◀ 快退 · 快进 ▶</Text>
  </Pressable>
}
