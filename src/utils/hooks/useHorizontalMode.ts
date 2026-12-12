import { isTV } from '@/utils/tv'
import { useWindowSize } from '@/utils/hooks'
import { isHorizontalMode } from '../tools'


export default () => {
  const windowSize = useWindowSize()

  return isTV || isHorizontalMode(windowSize.width, windowSize.height)
}
