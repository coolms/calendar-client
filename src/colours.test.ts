import { describe, expect, it } from 'vitest';
import { calendarColours, hexColour, INVITATIONS_COLOUR, itemColour, textOn } from './colours.js';
import { itemEvent } from './events.js';

const seven = calendarColours(Array.from({ length: 7 }, (_, n) => ({ id: `0${String(n)}` })));

describe('the colour an item is drawn in', () => {
    const words = { busy: 'Busy', untitled: 'Untitled' };
    const drawn = (color: string | null, calendarColour?: string) => {
        const event = itemEvent(
            { id: 'i', title: 'Standup', start: '2026-12-16T09:00:00Z', allDay: false, type: 'event', color },
            { words, calendarZone: 'UTC', ...(calendarColour === undefined ? {} : { calendarColour }) },
        );
        return [event.color, event.contrastColor];
    };

    it("is its own, else its calendar's, with the text that reads on it", () => {
        expect(drawn('#000080', '#e8c44a')).toEqual(['#000080', '#ffffff']);
        expect(drawn(null, '#e8c44a')).toEqual(['#e8c44a', '#1a1a1a']);
        expect(itemColour('', undefined)).toBeNull();
    });

    it('with neither, has no colour at all; one by name is kept, its text left to the stylesheet', () => {
        const none = itemEvent({ id: 'i', title: 'Standup', start: '2026-12-16T09:00:00Z', allDay: false, type: 'event' }, { words, calendarZone: 'UTC' });
        expect(none).not.toHaveProperty('color');
        expect(none).not.toHaveProperty('contrastColor');
        expect(drawn('teal')).toEqual(['teal', undefined]);
    });

    it('reads short and long hex alone', () => {
        expect([hexColour('#AbC'), hexColour(' #A1B2C3 '), hexColour('#12345'), hexColour('red'), hexColour(7)]).toEqual(['#aabbcc', '#a1b2c3', null, null, null]);
    });
});

describe('the colours of calendars', () => {
    it("are the server's where it gives one, else one each, which a calendar made later does not change", () => {
        const two = calendarColours([{ id: '02' }, { id: '01', color: null }]);
        expect(new Set(two.values()).size).toBe(2);
        const three = calendarColours([{ id: '03', color: '#123456' }, { id: '02' }, { id: '01' }]);
        expect(three).toEqual(new Map([['03', '#123456'], ...two]));
        expect(new Set([INVITATIONS_COLOUR.toLowerCase(), ...seven.values()]).size).toBe(8);
    });

    it('let text be read on each: 4.5 to 1 or better', () => {
        const light = (hex: string) => {
            const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        for (const colour of [...seven.values(), INVITATIONS_COLOUR]) {
            const [high, low] = [light(colour), light(textOn(colour)!)].sort((a, b) => b - a) as [number, number];
            expect((high + 0.05) / (low + 0.05), colour).toBeGreaterThanOrEqual(4.5);
        }
    });
});
