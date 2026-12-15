import { afterAll, describe, expect, it, vi } from 'vitest';

import {
  fakeEvent,
  fakeKeyword,
  fakeImage,
  fakeOccurrences,
  fakeOrganisation,
  fakePEvent,
  fakePlace,
} from '../../../utils/mockDataUtils';
import { PUBLICATION_STATUS } from '../../events/constants';
import {
  getEditEnrolmentEndDaysPayload,
  hasUpcomingOccurrences,
} from '../utils';

describe('hasUpcomingOccurrences', () => {
  afterAll(() => {
    vi.setSystemTime(vi.getRealSystemTime());
    vi.useRealTimers();
  });

  it('returns true when event has a future non-cancelled occurrence', () => {
    vi.setSystemTime(new Date('2026-05-10T10:00:00.000Z'));
    const event = fakeEvent({
      pEvent: fakePEvent({
        occurrences: fakeOccurrences(1, [
          {
            startTime: '2026-05-12T09:00:00.000Z',
            endTime: '2026-05-12T10:00:00.000Z',
            cancelled: false,
          },
        ]),
      }),
    });

    expect(hasUpcomingOccurrences(event)).toBe(true);
  });

  it('returns true for an ongoing occurrence whose endTime is in the future', () => {
    vi.setSystemTime(new Date('2026-05-10T10:00:00.000Z'));
    const event = fakeEvent({
      pEvent: fakePEvent({
        occurrences: fakeOccurrences(1, [
          {
            startTime: '2026-05-10T09:00:00.000Z',
            endTime: '2026-05-10T11:00:00.000Z',
            cancelled: false,
          },
        ]),
      }),
    });

    expect(hasUpcomingOccurrences(event)).toBe(true);
  });

  it('returns false when all occurrences have ended', () => {
    vi.setSystemTime(new Date('2026-05-10T10:00:00.000Z'));
    const event = fakeEvent({
      pEvent: fakePEvent({
        occurrences: fakeOccurrences(1, [
          {
            startTime: '2026-05-08T09:00:00.000Z',
            endTime: '2026-05-08T10:00:00.000Z',
            cancelled: false,
          },
        ]),
      }),
    });

    expect(hasUpcomingOccurrences(event)).toBe(false);
  });

  it('returns false when only future occurrences are cancelled', () => {
    vi.setSystemTime(new Date('2026-05-10T10:00:00.000Z'));
    const event = fakeEvent({
      pEvent: fakePEvent({
        occurrences: fakeOccurrences(1, [
          {
            startTime: '2026-05-12T09:00:00.000Z',
            endTime: '2026-05-12T10:00:00.000Z',
            cancelled: true,
          },
        ]),
      }),
    });

    expect(hasUpcomingOccurrences(event)).toBe(false);
  });

  it('returns false when there are no occurrences', () => {
    const event = fakeEvent({
      pEvent: fakePEvent({
        occurrences: fakeOccurrences(0),
      }),
    });

    expect(hasUpcomingOccurrences(event)).toBe(false);
  });
});

describe('getEditEnrolmentEndDaysPayload', () => {
  it('builds published event payload with stripped __typename and partial pEvent', () => {
    const event = fakeEvent({
      id: 'kultus:123',
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      startTime: '2026-05-01T09:00:00.000Z',
      endTime: '2026-06-01T15:00:00.000Z',
      location: fakePlace({
        internalId: 'https://api.hel.fi/linkedevents/v1/place/tprek:1/',
      }),
      images: [
        fakeImage({
          internalId: 'https://api.hel.fi/linkedevents/v1/image/1/',
        }),
      ],
      audience: [
        fakeKeyword({
          internalId: 'https://api.hel.fi/linkedevents/v1/keyword/yso:p1/',
        }),
      ],
      keywords: [
        fakeKeyword({
          internalId: 'https://api.hel.fi/linkedevents/v1/keyword/yso:p2/',
        }),
      ],
      pEvent: fakePEvent({
        neededOccurrences: 2,
        enrolmentEndDays: 5,
        organisation: fakeOrganisation({ id: 'org-1' }),
      }),
    });

    const payload = getEditEnrolmentEndDaysPayload({
      event,
      enrolmentEndDays: 0,
    });

    expect(payload.id).toBe('kultus:123');
    expect(payload.draft).toBe(false);
    expect(payload.startTime).toBe('2026-05-01T09:00:00.000Z');
    expect(payload.endTime).toBe('2026-06-01T15:00:00.000Z');
    expect(payload.organisationId).toBe('org-1');
    expect(payload.location).toEqual({
      internalId: 'https://api.hel.fi/linkedevents/v1/place/tprek:1/',
    });
    expect(payload.images).toEqual([
      { internalId: 'https://api.hel.fi/linkedevents/v1/image/1/' },
    ]);
    expect(payload.audience).toEqual([
      { internalId: 'https://api.hel.fi/linkedevents/v1/keyword/yso:p1/' },
    ]);
    expect(payload.keywords).toEqual([
      { internalId: 'https://api.hel.fi/linkedevents/v1/keyword/yso:p2/' },
    ]);
    expect(payload.pEvent).toEqual({
      neededOccurrences: 2,
      enrolmentEndDays: 0,
    });
    expect(JSON.stringify(payload)).not.toContain('__typename');
  });

  it('sets draft=true for draft events and omits location when absent', () => {
    const event = fakeEvent({
      publicationStatus: PUBLICATION_STATUS.DRAFT,
      location: null,
      pEvent: fakePEvent({
        neededOccurrences: 1,
        organisation: fakeOrganisation({ id: 'org-2' }),
      }),
    });

    const payload = getEditEnrolmentEndDaysPayload({
      event,
      enrolmentEndDays: 7,
    });

    expect(payload.draft).toBe(true);
    expect(payload).not.toHaveProperty('location');
    expect(payload.pEvent).toEqual({
      neededOccurrences: 1,
      enrolmentEndDays: 7,
    });
  });
});
