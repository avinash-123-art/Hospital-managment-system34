import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'medicare-hospital-management/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
