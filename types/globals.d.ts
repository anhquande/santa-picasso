// Globals shared between the classic scripts (specs/018-typescript-build).
// The modules in src/*.ts are IIFEs that publish their API on window; the rest of the app uses them by name.
// They are typed loosely for now (any); later steps can give them real interfaces.

declare var I18N: any;
declare var Santa: any;
declare var Board: any;
declare var Applause: any;
declare var Fireworks: any;
declare var CustomPics: any;
declare var WordList: any;
declare var Net: any;
declare var FIREBASE_CONFIG: any;
declare var EMULATOR: any;
declare var ACT_WORDS: any;
declare var ACT_HINTS: any;
declare var ACT_AGES: any;
declare var qrcode: any; // src/qrcode.js (third-party, Kazuhiko Arase, MIT)
declare var UI: import('../src/ui/bridge').Bridge; // React dialogs for the old scripts
declare var firebase: any; // Firebase compat SDK loaded from js/vendor/

interface Window {
  [key: string]: any; // app globals published with window.X = ...
  webkitAudioContext: typeof AudioContext;
}
