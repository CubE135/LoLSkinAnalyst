import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import { importX } from 'eslint-plugin-import-x'
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: ['.vite/**', 'out/**', 'node_modules/**', 'src/assets/js/ext/**']
  },
  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      importX.flatConfigs.recommended,
      importX.flatConfigs.electron,
      importX.flatConfigs.typescript
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver()]
    }
  }
)
