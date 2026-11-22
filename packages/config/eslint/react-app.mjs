// React app config (apps/*): react-internal rules + accessibility (jsx-a11y).
import jsxA11y from 'eslint-plugin-jsx-a11y';

import reactInternal from './react-internal.mjs';

/** @type {import('eslint').Linter.Config[]} */
const config = [...reactInternal, jsxA11y.flatConfigs.recommended];

export default config;
