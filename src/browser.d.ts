// What TypeScript does not know about the browser
interface Window {
  webkitAudioContext?: typeof AudioContext; // old Safari
  showDirectoryPicker(options: { id: string; mode: 'readwrite' }): Promise<any>; // Chrome and Edge
}
declare const firebase: any; // the Firebase SDK in js/vendor/, loaded by src/net.ts
