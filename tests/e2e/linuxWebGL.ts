// Use Mesa through Xvfb for the Linux game tests. Headless SwiftShader can starve the input loop.
// Chromium disables llvmpipe by default. Opt in only for the isolated virtual display on Actions.
export const linuxWebGL =
  process.platform === 'linux' && process.env.GITHUB_ACTIONS === 'true' && process.env.DISPLAY
    ? {
        headless: false,
        args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'],
      }
    : {};
