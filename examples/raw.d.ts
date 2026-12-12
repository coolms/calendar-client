// A file's text, as Vitest (through Vite) imports it with ?raw: the README test reads the README and the example so.
declare module '*?raw' {
    const text: string;
    export default text;
}
