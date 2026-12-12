// Restrict this transform to our own source; never patch React Native or dependencies.
const path = require('node:path')
const sourceRoot = path.resolve(__dirname, '../src') + path.sep
const wrapperFile = path.resolve(__dirname, '../src/components/tv/Focusable.tsx')
const TV_CONTROLS = new Set(['Pressable', 'TouchableOpacity', 'TouchableHighlight'])

module.exports = ({ types: t }) => ({
  name: 'lx-tv-focusable-controls',
  visitor: {
    ImportDeclaration(importPath, state) {
      const filename = state.filename || state.file.opts.filename || ''
      if (!filename.startsWith(sourceRoot) || filename === wrapperFile) return
      const node = importPath.node
      if (node.source.value !== 'react-native' || node.importKind === 'type') return
      const moved = node.specifiers.filter(spec => t.isImportSpecifier(spec) && spec.importKind !== 'type' && TV_CONTROLS.has(spec.imported.name))
      if (!moved.length) return
      const remaining = node.specifiers.filter(spec => !moved.includes(spec))
      // Metro resolves dependencies before runtime Babel aliases can run, so
      // use a real relative specifier rather than the @/components/tv alias.
      const relative = path.relative(path.dirname(filename), wrapperFile)
        .split(path.sep).join('/')
        .replace(/\.tsx$/, '')
      const replacement = t.importDeclaration(moved, t.stringLiteral(relative.startsWith('.') ? relative : './' + relative))
      if (remaining.length) {
        node.specifiers = remaining
        importPath.insertAfter(replacement)
      } else {
        importPath.replaceWith(replacement)
      }
    },
  },
})
