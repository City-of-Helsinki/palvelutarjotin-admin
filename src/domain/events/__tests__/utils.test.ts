import {
  getPastEventsDateRange,
  getPastEventsYearOptions,
  parsePastEventsYearParam,
  parsePlacesParam,
} from '../utils';

describe('past events year helpers', () => {
  describe('getPastEventsYearOptions', () => {
    it('returns descending options from currentYear to startYear', () => {
      expect(getPastEventsYearOptions(2023, 2020)).toEqual([
        { label: '2023', value: '2023' },
        { label: '2022', value: '2022' },
        { label: '2021', value: '2021' },
        { label: '2020', value: '2020' },
      ]);
    });

    it('includes currentYear when currentYear is earlier than startYear', () => {
      expect(getPastEventsYearOptions(2019, 2020)).toEqual([
        { label: '2019', value: '2019' },
      ]);
    });
  });

  describe('parsePastEventsYearParam', () => {
    it('returns the year when within the valid range', () => {
      expect(parsePastEventsYearParam('2022', 2026, 2020)).toBe('2022');
      expect(parsePastEventsYearParam('2020', 2026, 2020)).toBe('2020');
      expect(parsePastEventsYearParam('2026', 2026, 2020)).toBe('2026');
    });

    it.each([null, '', 'abc', '20', '20225', '2019', '2027'])(
      'falls back to currentYear for invalid value %p',
      (invalidParam) => {
        expect(parsePastEventsYearParam(invalidParam, 2026, 2020)).toBe('2026');
      }
    );
  });

  describe('getPastEventsDateRange', () => {
    it('uses end: "now" for the current year', () => {
      expect(getPastEventsDateRange('2026', 2026)).toEqual({
        start: '2026-01-01',
        end: 'now',
      });
    });

    it('uses full calendar year bounds for previous years', () => {
      expect(getPastEventsDateRange('2024', 2026)).toEqual({
        start: '2024-01-01',
        end: '2024-12-31',
      });
    });
  });
});

describe('parsePlacesParam', () => {
  it('returns an empty array for empty input', () => {
    expect(parsePlacesParam([])).toEqual([]);
    expect(parsePlacesParam(['', '  '])).toEqual([]);
  });

  it('handles repeated params, comma-separated values, whitespace, and duplicates', () => {
    expect(parsePlacesParam(['place1'])).toEqual(['place1']);
    expect(parsePlacesParam(['place1', 'place2'])).toEqual([
      'place1',
      'place2',
    ]);
    expect(parsePlacesParam(['place1, place2', 'place2, place3 '])).toEqual([
      'place1',
      'place2',
      'place3',
    ]);
  });
});
