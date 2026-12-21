import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  ...coreWebVitals,
  ...typescript,
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'next-env.d.ts',
      'public/**',
      // Build output: the app bundle, the frames copied into it, and the copy
      // Capacitor keeps inside the Xcode project.
      'mobile/dist/**',
      'mobile/public/**',
      'ios/**',
    ],
  },
];

export default config;
