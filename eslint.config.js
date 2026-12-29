import js from '@eslint/js';

const names = list => Object.fromEntries(list.split(' ').map(n => [n, 'readonly']));
const browser = names('document window location innerWidth scrollY requestAnimationFrame sessionStorage matchMedia addEventListener getComputedStyle setTimeout clearTimeout fetch Image HTMLImageElement IntersectionObserver ResizeObserver MutationObserver createImageBitmap performance innerHeight cancelAnimationFrame scrollTo OffscreenCanvas URLSearchParams DOMException AbortController history devicePixelRatio');
const node = names('process console URL fetch performance setTimeout Buffer');
const inTests = names('innerHeight scrollX Element NodeFilter scrollTo PerformanceObserver localStorage');   /* code that tests run inside the page */

export default [
  { ignores: ['dist/', 'dist-round-1/', 'github-demo/', 'node_modules/', '.cache/', 'checks/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error', 'no-implicit-globals': 'error', 'no-console': 'error',
      'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', 'no-script-url': 'error',
      /* text must never be turned into markup (N15.4) */
      'no-restricted-properties': ['error', { object: 'document', property: 'write' }, ...['innerHTML', 'outerHTML', 'insertAdjacentHTML'].map(property => ({ property, message: 'Use textContent or a <template>.' }))],
    },
  },
  { files: ['src/client/**', 'src/pages/*/client/**', 'src/demo/main.js', 'src/demo/returning.js', 'src/demo/not-found-link.js'], languageOptions: { globals: browser } },
  { files: ['*.mjs', 'scripts/**', 'tests/**', 'src/pages/*/page.js', 'src/demo/not-found.js'], languageOptions: { globals: { ...node, ...browser, ...inTests } }, rules: { 'no-console': 'off' } },
];
