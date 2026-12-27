const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['dist/*', '.expo/*', 'node_modules/*'] },
  {
    rules: {
      // React Native text is not HTML: apostrophes need no escaping.
      'react/no-unescaped-entities': 'off',
      // React Compiler purity rules flag the standard Animated useRef pattern; revisit when adopting the compiler.
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
    },
  },
];
