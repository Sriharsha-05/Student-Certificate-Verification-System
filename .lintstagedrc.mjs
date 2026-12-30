export default {
  'client/src/**/*.{ts,tsx}': [
    'prettier --write',
    'npm exec --workspace=client -- eslint --max-warnings=0',
  ],
  'server/src/**/*.ts': [
    'prettier --write',
    'npm exec --workspace=server -- eslint --max-warnings=0',
  ],
  'blockchain/contracts/**/*.sol': ['npm exec --workspace=blockchain -- solhint'],
  '**/*.{json,md,yml,yaml,mjs,js}': ['prettier --write'],
};
