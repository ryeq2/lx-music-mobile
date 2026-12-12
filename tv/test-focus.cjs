const assert = require('node:assert/strict')
const path = require('node:path')
const babel = require('@babel/core')
const plugin = require('./babel-plugin-focus.cjs')
const root = path.resolve(__dirname, '..')
function transform(code, filename = path.join(root, 'src/example.tsx')) {
  return babel.transformSync(code, { filename, configFile: false, babelrc: false,
    parserOpts: { plugins: ['typescript', 'jsx'] }, plugins: [plugin] }).code
}
let output = transform("import { View, Pressable as P, TouchableOpacity } from 'react-native'")
assert.match(output, /View.*from ['"]react-native['"]/)
assert.match(output, /Pressable as P, TouchableOpacity.*from ['"]@\/components\/tv\/Focusable['"]/)
output = transform("import type { Pressable } from 'react-native'")
assert.doesNotMatch(output, /components\/tv/)
output = transform("import { Pressable } from 'react-native'", path.join(root, 'node_modules/dependency/index.js'))
assert.doesNotMatch(output, /components\/tv/)
output = transform("import { Pressable } from 'react-native'", path.join(root, 'src/components/tv/Focusable.tsx'))
assert.doesNotMatch(output, /from ['"]@\/components\/tv/)
output = transform("import RN, { View, TouchableHighlight as TH } from 'react-native'")
assert.match(output, /import RN,.*View.*from ['"]react-native['"]/)
assert.match(output, /TouchableHighlight as TH.*components\/tv\/Focusable/)
console.log('PASS: TV focus transform, aliases, type imports, native-wrapper and dependency exclusions')
