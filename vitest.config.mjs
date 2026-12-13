// The tests run in Node: the package draws nothing itself, so no browser is needed. Its globals (describe, it, expect,
// vi) are on, as the admin's Vitest suite has them, so the helpers' tests read the same in both places.
export default {
    test: {
        environment: 'node',
        globals: true,
        include: ['src/**/*.test.ts'],
        // The stylesheet is read as text by a test (calendar.css?raw); Vitest gives an empty string for CSS it does not
        // process, so this one file is processed.
        css: { include: [/calendar\.css/] },
    },
};
