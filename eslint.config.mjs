import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'public/**/*', 'scripts/**/*', 'tests/**/*', 'server.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
