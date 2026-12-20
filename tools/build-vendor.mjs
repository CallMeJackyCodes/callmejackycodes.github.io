// Bundles the third-party libraries the homepage uses into self-hosted ES modules in assets/vendor/
// (the site's CSP allows only its own scripts, so nothing loads from a CDN). Run: node tools/build-vendor.mjs
import { build } from 'esbuild';
const common = { bundle: true, format: 'esm', minify: true, target: 'es2020', legalComments: 'inline', logLevel: 'warning' };
await build({ ...common, entryPoints: ['node_modules/@chenglou/pretext/dist/layout.js'], outfile: 'assets/vendor/pretext.js' });
await build({ ...common, entryPoints: ['components/canvasui/RetroDither/RetroDitherVanilla.ts'], outfile: 'assets/vendor/retro-dither.js' });
console.log('vendor bundles written to assets/vendor/');
