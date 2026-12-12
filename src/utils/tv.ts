import { NativeModules, Platform } from 'react-native'

// TV builds also enable this on generic boxes reporting UI_MODE_TYPE_NORMAL.
export const isTV: boolean = Platform.isTV || NativeModules.LXTV?.enabled === true
