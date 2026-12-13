import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const typescript = ['**/*.ts', '**/*.tsx']
const nodeGlobals = Object.fromEntries([
  'Buffer', 'URL', 'URLSearchParams', '__dirname', 'console', 'exports', 'fetch', 'module', 'process', 'require',
].map(name => [name, 'readonly']))

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.next/**', '**/.expo/**', '**/next-env.d.ts', '**/expo-env.d.ts', '**/test-results/**'] },
  { ...js.configs.recommended, files: typescript },
  ...tseslint.configs.recommended.map(config => ({ ...config, files: typescript })),
  { ...js.configs.recommended, files: ['**/*.cjs', '**/*.mjs'], languageOptions: { globals: nodeGlobals } },
)
