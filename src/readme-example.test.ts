import readme from '../README.md?raw';
import example from '../examples/use-it.ts?raw';

/**
 * The README's "Use it" example is the code examples/use-it.ts carries, which the typecheck compiles: its imports at
 * the top of the file and its body below the marker line, byte for byte. A README edited without the example, or the
 * other way round, fails here; a package change the example no longer fits fails the typecheck.
 */
describe('the README example', () => {
    const block = /```ts\n([\s\S]*?)\n```/.exec(readme)?.[1] ?? '';
    const lines = block.split('\n');
    const imports = lines.filter(line => line.startsWith('import ')).join('\n');
    const body = lines.filter(line => !line.startsWith('import ')).join('\n').replace(/^\n+/, '');

    it('is found in the README', () => {
        expect(block).toContain('calendarOptions(');
    });

    it('its imports open the compiled example', () => {
        expect(example).toContain(imports + '\n');
    });

    it('its body is the compiled example below the marker line', () => {
        const marker = '// --- the README from here ---\n';
        expect(example).toContain(marker);
        expect(example.slice(example.indexOf(marker) + marker.length)).toBe(body + '\n');
    });
});
