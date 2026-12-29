// Use Mesa through Xvfb for the Linux game tests. Headless SwiftShader can starve the input loop.
export const linuxWebGL =
  process.platform === 'linux' && process.env.GITHUB_ACTIONS && process.env.DISPLAY
    ? { headless: false, args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] }
    : {};
