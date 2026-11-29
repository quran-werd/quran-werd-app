module.exports = {
  preset: 'jest-expo',
  // immer's "react-native" export is an ES module Jest can't run untransformed
  moduleNameMapper: {
    '^immer$': '<rootDir>/node_modules/immer/dist/cjs/index.js',
    // Same for react-redux's "react-native" ESM build (component tests).
    '^react-redux$': '<rootDir>/node_modules/react-redux/dist/cjs/index.js',
  },
};
