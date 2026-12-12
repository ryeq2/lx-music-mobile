// import { createStyle } from '@/utils/tools'
import { isTV } from '@/utils/tv'
import { useImperativeHandle, forwardRef, useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { Modal, TouchableWithoutFeedback, View, NativeModules, findNodeHandle, type ModalProps as _ModalProps } from 'react-native'
import { useStatusbarHeight } from '@/store/common/hook'
// import { useWindowSize } from '@/utils/hooks'

// const styles = createStyle({
//   container: {
//     flex: 1,
//   },
//   // mask: {
//   //   position: 'absolute',
//   //   top: 0,
//   //   left: 0,
//   //   bottom: 0,
//   //   right: 0,
//   //   // width: '100%',
//   //   // height: '100%',
//   // },
// })

export interface ModalProps extends Omit<_ModalProps, 'visible'> {
  onHide?: () => void
  /**
   * 按返回键是否隐藏
   */
  keyHide?: boolean
  /**
   * 点击背景是否隐藏
   */
  bgHide?: boolean
  /**
   * 背景颜色
   */
  bgColor?: string
  /**
   * 是否填充状态栏
   */
  statusBarPadding?: boolean
}


export interface ModalType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<ModalType, ModalProps>(({
  onHide = () => {},
  keyHide = true,
  bgHide = true,
  bgColor = 'rgba(0,0,0,0)',
  statusBarPadding = true,
  children,
  ...props
}: ModalProps, ref) => {
  const [visible, setVisible] = useState(false)
  const contentRef = useRef<View>(null)
  const modalTag = useRef<number | null>(null)
  const attachFocus = useCallback(() => {
    if (!isTV) return
    const tag = findNodeHandle(contentRef.current)
    if (tag != null) { modalTag.current = tag; NativeModules.LXTV?.attachModal(tag) }
  }, [])
  useEffect(() => {
    if (!isTV || !visible) return
    const timer = setTimeout(attachFocus, 180)
    return () => {
      clearTimeout(timer)
      if (modalTag.current != null) NativeModules.LXTV?.detachModal(modalTag.current)
      modalTag.current = null
    }
  }, [visible, attachFocus])
  // const { window: windowSize } = useWindowSize()
  const statusBarHeight = useStatusbarHeight()
  const handleRequestClose = () => {
    if (keyHide) {
      setVisible(false)
      onHide()
    }
  }
  const handleBgClose = () => {
    if (bgHide) {
      setVisible(false)
      onHide()
    }
  }

  useImperativeHandle(ref, () => ({
    setVisible(_visible) {
      if (visible == _visible) return
      setVisible(_visible)
      if (!_visible) onHide()
    },
  }))

  const memoChildren = useMemo(() => children, [children])

  return (
    <Modal
      animationType="fade"
      transparent={true}
      hardwareAccelerated={true}
      statusBarTranslucent={true}
      visible={visible}
      onRequestClose={handleRequestClose}
      onShow={attachFocus}
      {...props}
    >
      {/* <StatusBar /> */}
      {/* <View style={{ flex: 1, paddingTop: statusBarPadding ? StatusBar.currentHeight : 0 }}> */}
      {isTV
        ? <View ref={contentRef} collapsable={false} style={{ flex: 1, backgroundColor: bgColor }}>
            {memoChildren}
          </View>
        : <TouchableWithoutFeedback style={{ flex: 1, paddingTop: statusBarPadding ? statusBarHeight : 0 }} onPress={handleBgClose}>
            <View style={{ flex: 1, backgroundColor: bgColor }}>{memoChildren}</View>
          </TouchableWithoutFeedback>}

      {/* </View> */}
    </Modal>
  )
})
