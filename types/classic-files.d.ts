// List of the classic scripts in this build: script name -> file name under js/ (see vite.config.js).
declare module 'virtual:classic-files' {
  const files: Record<string, string>;
  export default files;
}
