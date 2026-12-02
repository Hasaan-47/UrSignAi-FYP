// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Demo mode (EXPO_PUBLIC_DEMO=1, see `npm run demo`): run the whole app with no
// backend, no Supabase and no camera. App code is untouched — we just swap these
// modules for local fakes in ./demo when they are imported from app code.
if (process.env.EXPO_PUBLIC_DEMO === '1') {
  const demoDir = path.resolve(__dirname, 'demo');
  const aliases = {
    'expo-camera': path.join(demoDir, 'expo-camera-mock.tsx'),
    '@supabase/supabase-js': path.join(demoDir, 'supabase-mock.ts'),
  };
  const upstream = config.resolver.resolveRequest;

  config.resolver.resolveRequest = (context, moduleName, platform) => {
    const target = aliases[moduleName];
    const origin = context.originModulePath || '';
    if (target && !origin.includes(`${path.sep}node_modules${path.sep}`) && !origin.startsWith(demoDir)) {
      return { type: 'sourceFile', filePath: target };
    }
    return (upstream || context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = config;
