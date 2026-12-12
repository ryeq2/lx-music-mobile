import { pinyin } from '@/vendor/pinyin-pro'

// Small offline seed set; history and provider suggestions are merged at runtime.
export const seedWords = ['周杰伦', '林俊杰', '陈奕迅', '邓紫棋', '薛之谦', '许嵩', '许巍', '李荣浩', '张学友', '刘德华', '王菲', '孙燕姿', '五月天', '凤凰传奇', '毛不易', '汪苏泷', '张杰', '梁静茹', '张碧晨', '王力宏', '陶喆', '任贤齐', '李健', '刘若英', '张韶涵', '陈楚生', '伍佰', '赵雷', 'Beyond', 'Taylor Swift', 'Adele', '晴天', '七里香', '稻香', '青花瓷', '夜曲', '告白气球', '简单爱', '一路向北', '听妈妈的话', '不能说的秘密', '明明就', '说好的幸福呢', '小幸运', '后来', '十年', '红豆', '富士山下', '孤勇者', '海阔天空', '光辉岁月', '真的爱你', '成都', '南山南', '平凡之路', '蓝莲花', '起风了', '如愿', '人世间', '漠河舞厅', '乌梅子酱', '大鱼', '年少有为', '演员', '消愁', '体面', '这世界那么多人', '月亮代表我的心', '最炫民族风', '奢香夫人', '荷塘月色', '有何不可', '半城烟沙', '如果当时', '素颜', '爱情转移', '岁月神偷', '追光者', '童话', '勇气', '遇见', '燕归巢', '修炼爱情', '江南', '可惜没如果', '一千年以后', '不为谁而作的歌', '我们的爱', '传奇', '旅行的意义', '贝加尔湖畔', '风吹麦浪', '假如爱有天意', '一生所爱', '偏偏喜欢你', '千千阙歌', '遥远的她', '吻别', '忘情水', '朋友', '童年', '同桌的你']
const cached = new Map<string, string>()
export const normalizeSearch = (word: string) => word.toLowerCase().replace(/[\s'’·\-]/g, '')
export const initialsOf = (word: string) => {
  let value = cached.get(word)
  if (value === undefined) {
    value = normalizeSearch(pinyin(word, { pattern: 'first', toneType: 'none', type: 'array' }).join(''))
    if (cached.size > 1000) cached.clear()
    cached.set(word, value)
  }
  return value
}
export const getLocalSuggestions = (query: string, history: string[], remote: string[]) => {
  const q = normalizeSearch(query)
  const words = [...new Set([...history, ...remote, ...seedWords].filter(Boolean))]
  if (!q) return [...new Set([...history, ...seedWords])].slice(0, 40)
  const initials = /^[a-z]+$/.test(q)
  return words.filter(word => normalizeSearch(word).includes(q) || (initials && initialsOf(word).startsWith(q))).slice(0, 40)
}
