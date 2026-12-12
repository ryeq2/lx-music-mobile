import { isTV } from '@/utils/tv'
import { memo } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { confirmDialog, createStyle, exitApp as backHome } from '@/utils/tools'
import { NAV_MENUS } from '@/config/constant'
import type { InitState } from '@/store/common/state'
import { exitApp, setNavActiveId } from '@/core/common'
import { BorderWidths } from '@/theme'
import { useSettingValue } from '@/store/setting/hook'

const styles = createStyle({
  container: {
    flexGrow: 0,
    borderRightWidth: BorderWidths.normal,
    paddingBottom: 10,
    width: isTV ? 160 : 68,
  },
  header: { paddingTop: 15, paddingBottom: 15, alignItems: 'center' },
  menus: { flex: 1 },
  list: { paddingBottom: 15 },
  menuItem: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: isTV ? 12 : 0,
    justifyContent: isTV ? 'flex-start' : 'center',
    alignItems: 'center',
    minHeight: isTV ? 56 : undefined,
  },
  iconContent: { alignItems: 'center' },
  text: { paddingLeft: 12 },
})

type IdType = InitState['navActiveId'] | 'nav_exit' | 'back_home'

const MenuItem = ({ id, icon, onPress }: {
  id: IdType
  icon: string
  onPress: (id: IdType) => void
}) => {
  const activeId = useNavActiveId()
  const theme = useTheme()
  const t = useI18n()
  const active = activeId === id
  const label = id === 'back_home' ? '返回桌面' : id === 'nav_exit' ? '退出' : t(id)
  const content = <>
    <View style={styles.iconContent}>
      <Icon name={icon} size={isTV ? 24 : 20} color={active ? theme['c-primary-font-active'] : theme['c-font-label']} />
    </View>
    {isTV ? <Text style={styles.text} size={17}>{label}</Text> : null}
  </>
  // The selected item must remain focusable, otherwise returning from content
  // can skip the current section or leave focus stranded in a virtualized list.
  return active && !isTV
    ? <View style={styles.menuItem}>{content}</View>
    : <TouchableOpacity
        style={styles.menuItem}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        hasTVPreferredFocus={isTV && active}
        onPress={() => { onPress(id) }}
      >{content}</TouchableOpacity>
}

export default memo(() => {
  const theme = useTheme()
  const statusBarHeight = useStatusbarHeight()
  const showBackBtn = useSettingValue('common.showBackBtn')
  const showExitBtn = useSettingValue('common.showExitBtn')
  const handlePress = (id: IdType) => {
    switch (id) {
      case 'nav_exit':
        void confirmDialog({
          message: global.i18n.t('exit_app_tip'),
          confirmButtonText: global.i18n.t('list_remove_tip_button'),
        }).then(isExit => { if (isExit) exitApp('Exit Btn') })
        return
      case 'back_home':
        backHome()
        return
    }
    global.app_event.changeMenuVisible(false)
    setNavActiveId(id)
  }
  return (
    <View style={{ ...styles.container, borderRightColor: theme['c-border-background'] }}>
      <View style={{ ...styles.header, paddingTop: statusBarHeight + 15 }}>
        <Icon name="logo" color={theme['c-primary-dark-100-alpha-300']} size={26} />
        {isTV ? <Text size={16}>LX Music TV</Text> : null}
      </View>
      <ScrollView style={styles.menus}>
        <View style={styles.list}>
          {NAV_MENUS.map(menu => <MenuItem key={menu.id} id={menu.id} icon={menu.icon} onPress={handlePress} />)}
        </View>
      </ScrollView>
      {showBackBtn ? <MenuItem id="back_home" icon="home" onPress={handlePress} /> : null}
      {showExitBtn ? <MenuItem id="nav_exit" icon="exit2" onPress={handlePress} /> : null}
    </View>
  )
})
