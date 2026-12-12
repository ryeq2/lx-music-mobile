const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')
const plugin = require('./babel-plugin-focus.cjs')
const root = path.resolve(__dirname, '..')
const wrapper = path.resolve(root, 'src/components/tv/Focusable.tsx')
function transform(code, filename = path.join(root, 'src/example.tsx')) {
  return babel.transformSync(code, { filename, configFile: false, babelrc: false,
    parserOpts: { plugins: ['typescript', 'jsx'] }, plugins: [plugin] }).code
}
function importsOf(code) {
  return [...code.matchAll(/import[^;]*?from ['"]([^'"]+)['"]/g)].map(m => m[1])
}
function importedPath(code) {
  return code.match(/from ['"]([^'"]+)['"]/)?.[1]
}
let output = transform("import { View, Pressable as P, TouchableOpacity } from 'react-native'")
assert.match(output, /View.*from ['"]react-native['"]/)
assert.match(output, /Pressable as P, TouchableOpacity/)
let spec = importsOf(output).find(candidate => candidate !== 'react-native')
assert.ok(spec, 'expected a moved import specifier')
assert.equal(path.resolve(path.dirname(path.join(root, 'src/example.tsx')), spec) + '.tsx', wrapper)
output = transform("import type { Pressable } from 'react-native'")
assert.doesNotMatch(output, /components\/tv/)
output = transform("import { Pressable } from 'react-native'", path.join(root, 'node_modules/dependency/index.js'))
assert.doesNotMatch(output, /components\/tv/)
output = transform("import { Pressable } from 'react-native'", wrapper)
assert.doesNotMatch(output, /from ['"]\.\.?/)
output = transform("import RN, { View, TouchableHighlight as TH } from 'react-native'")
assert.match(output, /import RN,.*View.*from ['"]react-native['"]/)
assert.match(output, /TouchableHighlight as TH/)
// Mixed imports keep react-native for the untouched View and add a separate TV import.
const mixedImports = importsOf(output)
assert.ok(mixedImports.includes('react-native'), 'react-native import should remain for View')
const movedImport = mixedImports.find(spec => spec !== 'react-native')
assert.ok(movedImport, 'expected moved TV control import')
assert.equal(path.resolve(path.dirname(path.join(root, 'src/example.tsx')), movedImport) + '.tsx', wrapper)
assert.equal(fs.existsSync(wrapper), true)
console.log('PASS: TV focus transform, relative imports, aliases, type imports, native-wrapper and dependency exclusions')
