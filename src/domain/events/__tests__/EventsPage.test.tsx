import { MockedResponse } from '@apollo/client/testing';
import { configure, waitFor, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';

import {
  Event,
  EventsDocument,
  MyProfileDocument,
  PlaceDocument,
} from '../../../generated/graphql';
import {
  fakeEvent,
  fakeEvents,
  fakeLocalizedObject,
  fakeOrganisations,
  fakePerson,
  fakePlace,
} from '../../../utils/mockDataUtils';
import { customRender } from '../../../utils/testUtils';
import * as useOrganisationContext from '../../organisation/contextProviders/useOrganisationContext';
import { EVENT_SORT_KEYS, PAGE_SIZE, PUBLICATION_STATUS } from '../constants';
import EventsPage from '../EventsPage';

configure({ defaultHidden: true });

afterEach(() => {
  vi.useRealTimers();
});

const places = [
  {
    id: 'placeId1',
    name: fakeLocalizedObject('Paikka1'),
  },
  {
    id: 'placeId2',
    name: fakeLocalizedObject('Paikka2'),
  },
];

const eventOverrides: Partial<Event>[] = Array.from({ length: 10 }).map(
  (_, i) => {
    const number = i + 1;
    return {
      name: fakeLocalizedObject(`Tapahtuma ${number}`),
      shortDescription: fakeLocalizedObject(`Lyhyt kuvaus ${number}`),
      description: fakeLocalizedObject(`Pitkä kuvaus ${number}`),
    };
  }
);

const organisationsMock = fakeOrganisations();

// eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
const activeOrganisation = organisationsMock.edges[0]?.node!;

const eventsMock1 = fakeEvents(5, eventOverrides.slice(0, 5));
const eventsMock2 = fakeEvents(5, eventOverrides.slice(5));
const activePlaceEvents = fakeEvents(5);
const pastEvents = fakeEvents(5);
const draftEvents = fakeEvents(
  5,
  Array(5).fill({ publicationStatus: PUBLICATION_STATUS.DRAFT })
);

eventsMock1.meta.next = 'https://test.fi?page=2';
eventsMock2.meta.next = 'https://test.fi?page=3';

const baseVariables = {
  pageSize: PAGE_SIZE,
  publisher: activeOrganisation?.publisherId,
  sort: EVENT_SORT_KEYS.START_TIME,
  text: '',
  showAll: true,
  location: '',
};

const currentYear = new Date().getFullYear();

const pastEventsBaseVariables = {
  ...baseVariables,
  sort: EVENT_SORT_KEYS.START_TIME_DESC,
  publicationStatus: PUBLICATION_STATUS.PUBLIC,
};

const createPastEventsMock = ({
  year,
  events = pastEvents,
  isCurrentYear = Number(year) === currentYear,
  variablesOverride = {},
}: {
  year: number | string;
  events?: ReturnType<typeof fakeEvents>;
  isCurrentYear?: boolean;
  variablesOverride?: Record<string, unknown>;
}): MockedResponse => ({
  request: {
    query: EventsDocument,
    variables: {
      ...pastEventsBaseVariables,
      start: `${year}-01-01`,
      end: isCurrentYear ? 'now' : `${year}-12-31`,
      ...variablesOverride,
    },
  },
  result: {
    data: {
      events,
    },
  },
});

const getApolloMocks = (year = currentYear): MockedResponse[] => [
  // upcoming events
  {
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        start: 'now',
      },
    },
    result: {
      data: {
        events: eventsMock1,
      },
    },
  },
  // eventsWithoutOccurrencesData - draft events
  {
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        publicationStatus: PUBLICATION_STATUS.DRAFT,
      },
    },
    result: {
      data: {
        events: draftEvents,
      },
    },
  },
  // past events
  createPastEventsMock({ year, isCurrentYear: true }),
  // active events
  {
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        start: 'now',
      },
    },
    result: {
      data: {
        events: eventsMock1,
      },
    },
  },
  // load more mock
  {
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        start: 'now',
        page: 2,
      },
    },
    result: {
      data: {
        events: eventsMock2,
      },
    },
  },
  {
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        start: 'now',
        page: 3,
      },
    },
    error: new Error('Error!'),
  },
  {
    request: {
      query: MyProfileDocument,
      variables: {},
    },
    result: {
      data: {
        myProfile: fakePerson({
          organisations: organisationsMock,
          placeIds: places.map((place) => place.id),
        }),
      },
    },
  },
  ...places.map(({ id, name }) => ({
    request: {
      query: PlaceDocument,
      variables: {
        id,
      },
    },
    result: {
      data: {
        place: fakePlace({ name, id }),
      },
    },
  })),
];

const apolloPlaceEventMocks = [
  // active place events
  ...places.map(({ id }) => ({
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        location: id,
        start: 'now',
        publicationStatus: PUBLICATION_STATUS.PUBLIC,
      },
    },
    result: {
      data: {
        events: activePlaceEvents,
      },
    },
  })),
  // past place events
  ...places.map(({ id }) =>
    createPastEventsMock({
      year: currentYear,
      isCurrentYear: true,
      variablesOverride: { location: id },
    })
  ),
  // draft place events
  ...places.map(({ id }) => ({
    request: {
      query: EventsDocument,
      variables: {
        ...baseVariables,
        location: id,
        publicationStatus: PUBLICATION_STATUS.DRAFT,
      },
    },
    result: {
      data: {
        events: pastEvents,
      },
    },
  })),
];

const renderComponent = ({
  mocks,
  routes = ['/'],
  year,
}: {
  mocks?: MockedResponse[];
  routes?: string[];
  year?: number;
} = {}) => {
  vi.spyOn(useOrganisationContext, 'default').mockImplementation(() => ({
    activeOrganisation,
    setActiveOrganisation: vi.fn(),
  }));
  return customRender(<EventsPage />, {
    mocks: [...(mocks ?? []), ...getApolloMocks(year)],
    routes,
  });
};

test('renders events list and load more events button works', async () => {
  vi.setSystemTime(new Date(2020, 5, 20));
  const consoleErrorSpy = vi
    .spyOn(console, 'error')
    .mockImplementation(() => {});

  renderComponent({ year: 2020 });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 5 kpl` },
    { timeout: 2_000 }
  );

  for (const event of eventOverrides.slice(0, 5)) {
    await screen.findByText(event.name!.fi!);
    await screen.findByText(event.shortDescription!.fi!);
    await waitFor(() =>
      expect(screen.queryByText(event.description!.fi!)).not.toBeInTheDocument()
    );
  }

  // shouldn't be in the document before fetching more event
  await waitFor(() => {
    expect(
      screen.queryByText(eventOverrides[6].shortDescription!.fi!)
    ).not.toBeInTheDocument();
  });

  await userEvent.click(
    (await screen.findAllByRole('button', { name: /näytä lisää/i }))[0]
  );

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByText(eventOverrides[5].name!.fi!);
  for (const event of eventOverrides.slice(5, 11)) {
    await screen.findByText(event.name!.fi!);
  }

  await userEvent.click(
    await screen.findByRole('button', { name: /näytä lisää/i })
  );

  await screen.findByRole('alert', {
    name: 'Tapahtumien lataaminen epäonnistui',
  });

  expect(consoleErrorSpy.mock.calls.at(-1)).toMatchInlineSnapshot(`
    [
      "Failed to fetch more events",
      {
        "error": [ApolloError: Error!],
      },
    ]
  `);
}, 20_000);

test('events can be searched with text', async () => {
  const eventName = 'Haettu tapahtuma';
  const eventDescription = 'Haetun tapahtuma kuvaus';
  const textSearchEventsMock = fakeEvents(1, [
    {
      name: fakeLocalizedObject(eventName),
      shortDescription: fakeLocalizedObject(eventDescription),
      description: fakeLocalizedObject(eventDescription),
    },
  ]);
  const searchMock = {
    mocks: [
      {
        request: {
          query: EventsDocument,
          variables: {
            ...baseVariables,
            start: 'now',
            text: eventName,
          },
        },
        result: {
          data: {
            events: textSearchEventsMock,
          },
        },
      },
      ...getApolloMocks().map((mock) =>
        mock.request.query === EventsDocument
          ? {
              ...mock,
              request: {
                ...mock.request,
                variables: {
                  ...mock.request.variables,
                  text: eventName,
                },
              },
            }
          : mock
      ),
    ],
  };
  renderComponent(searchMock);
  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  const searchInput = await screen.findByRole('textbox', {
    name: /haku/i,
  });
  await userEvent.type(searchInput, eventName);
  await waitFor(() => expect(searchInput).toHaveValue(eventName));

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 1 kpl` },
    { timeout: 2_000 }
  );
  expect(await screen.findByText(eventName)).toBeInTheDocument();
  expect(await screen.findByText(eventDescription)).toBeInTheDocument();

  await userEvent.clear(searchInput);
  await waitFor(() => expect(searchInput).toHaveValue(''));

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 5 kpl` },
    { timeout: 2_000 }
  );
}, 20_000);

test('events can be searched with places from user profile', async () => {
  // events that have matching placeId
  const events = [
    {
      placeId: places[0].id,
      eventName: 'Haettu tapahtuma',
      eventDescription: 'Haetun tapahtuma kuvaus',
    },
    {
      placeId: places[1].id,
      eventName: 'Haettu tapahtuma2',
      eventDescription: 'Haetun tapahtuma kuvaus2',
    },
  ];
  const searchMock = {
    mocks: [
      ...events.map((event) => ({
        request: {
          query: EventsDocument,
          variables: {
            ...baseVariables,
            start: 'now',
            location: event.placeId,
          },
        },
        result: {
          data: {
            events: fakeEvents(1, [
              fakeEvent({
                name: fakeLocalizedObject(event.eventName),
                shortDescription: fakeLocalizedObject(event.eventDescription),
              }),
            ]),
          },
        },
      })),
      ...apolloPlaceEventMocks,
    ],
  };
  renderComponent(searchMock);

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 5 kpl` },
    { timeout: 2_000 }
  );

  // Test first place filter and clear it
  const placesDropdownToggle = await screen.findByRole('combobox', {
    name: /Paikat./i,
  });
  await userEvent.click(placesDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: places[0].name!.fi! })
  );
  await userEvent.click(placesDropdownToggle);

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 1 kpl` },
    { timeout: 2_000 }
  );
  expect(await screen.findByText(events[0].eventName)).toBeInTheDocument();
  expect(
    await screen.findByText(events[0].eventDescription)
  ).toBeInTheDocument();

  const clearPlacesButton = await screen.findByRole('button', {
    name: /tyhjennä kaikki paikat/i,
  });
  await userEvent.click(clearPlacesButton);

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 5 kpl` },
    { timeout: 2_000 }
  );

  await userEvent.click(placesDropdownToggle);

  // Test second place filter
  await userEvent.click(
    await screen.findByRole('option', { name: places[1].name!.fi! })
  );

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  await screen.findByRole(
    'heading',
    { name: `Tapahtumat 1 kpl` },
    { timeout: 2_000 }
  );
  expect(await screen.findByText(events[1].eventName)).toBeInTheDocument();
  expect(
    await screen.findByText(events[1].eventDescription)
  ).toBeInTheDocument();
}, 20_000);

test('past events show sort order subtitle, filter by year, and persist in URL', async () => {
  const previousYear = String(currentYear - 1);
  const previousYearEventName = 'Edellisen vuoden tapahtuma';

  const previousYearEventsMock = fakeEvents(1, [
    {
      name: fakeLocalizedObject(previousYearEventName),
      shortDescription: fakeLocalizedObject('Edellisen vuoden kuvaus'),
    },
  ]);

  renderComponent({
    mocks: [
      createPastEventsMock({
        year: previousYear,
        events: previousYearEventsMock,
      }),
    ],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  expect(
    screen.getByText('Järjestetty aikaisimmasta viimeisimpään')
  ).toBeInTheDocument();
  expect(
    screen.getByText('Järjestetty vanhimmasta uusimpaan')
  ).toBeInTheDocument();
  expect(
    screen.getByText('Järjestetty uusimmasta vanhimpaan')
  ).toBeInTheDocument();

  const yearDropdownToggle = await screen.findByRole('combobox', {
    name: /Menneiden tapahtumien vuosi/i,
  });
  expect(yearDropdownToggle).toHaveTextContent(String(currentYear));

  // Select previous year
  await userEvent.click(yearDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: previousYear })
  );

  expect(await screen.findByText(previousYearEventName)).toBeInTheDocument();
  expect(window.location.search).toContain(`pastEventsYear=${previousYear}`);
}, 20_000);

test('past events reads initial year from URL and shows empty state while keeping year selector visible', async () => {
  const emptyYear = '2022';
  const fallbackYear = '2021';
  const fallbackYearEventName = 'Vuoden 2021 tapahtuma';

  renderComponent({
    routes: [`/?pastEventsYear=${emptyYear}`],
    mocks: [
      createPastEventsMock({
        year: emptyYear,
        events: fakeEvents(0),
      }),
      createPastEventsMock({
        year: fallbackYear,
        events: fakeEvents(1, [
          {
            name: fakeLocalizedObject(fallbackYearEventName),
          },
        ]),
      }),
    ],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  expect(
    await screen.findByText(`Ei menneitä tapahtumia vuodelta ${emptyYear}`)
  ).toBeInTheDocument();

  const yearDropdownToggle = await screen.findByRole('combobox', {
    name: /Menneiden tapahtumien vuosi/i,
  });
  expect(yearDropdownToggle).toHaveTextContent(emptyYear);

  // User can switch from an empty year to another year
  await userEvent.click(yearDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: fallbackYear })
  );

  expect(await screen.findByText(fallbackYearEventName)).toBeInTheDocument();
}, 20_000);

test('past events shows error state instead of empty state when query fails', async () => {
  const failingYear = '2022';
  const fallbackYear = '2021';
  const fallbackYearEventName = 'Vuoden 2021 tapahtuma';

  renderComponent({
    routes: [`/?pastEventsYear=${failingYear}`],
    mocks: [
      {
        request: {
          query: EventsDocument,
          variables: {
            ...pastEventsBaseVariables,
            start: `${failingYear}-01-01`,
            end: `${failingYear}-12-31`,
          },
        },
        error: new Error('Failed to load past events'),
      },
      createPastEventsMock({
        year: fallbackYear,
        events: fakeEvents(1, [
          {
            name: fakeLocalizedObject(fallbackYearEventName),
          },
        ]),
      }),
    ],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  expect(
    await screen.findByText('Menneiden tapahtumien lataaminen epäonnistui')
  ).toBeInTheDocument();
  expect(
    screen.queryByText(`Ei menneitä tapahtumia vuodelta ${failingYear}`)
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Menneet tapahtumat' })
  ).toBeInTheDocument();

  // User can still switch to another year after an error
  const yearDropdownToggle = await screen.findByRole('combobox', {
    name: /Menneiden tapahtumien vuosi/i,
  });
  await userEvent.click(yearDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: fallbackYear })
  );

  expect(await screen.findByText(fallbackYearEventName)).toBeInTheDocument();
  expect(
    screen.queryByText('Menneiden tapahtumien lataaminen epäonnistui')
  ).not.toBeInTheDocument();
}, 20_000);

test('past events does not show empty state when query is skipped without data', async () => {
  vi.spyOn(useOrganisationContext, 'default').mockImplementation(() => ({
    activeOrganisation: null,
    setActiveOrganisation: vi.fn(),
  }));

  customRender(<EventsPage />, {
    mocks: getApolloMocks(),
    routes: ['/'],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  expect(
    screen.queryByText(`Ei menneitä tapahtumia vuodelta ${currentYear}`)
  ).not.toBeInTheDocument();
  expect(
    screen.queryByText('Menneiden tapahtumien lataaminen epäonnistui')
  ).not.toBeInTheDocument();
}, 20_000);

test('text and place filters persist in URL and are preserved when opening an event', async () => {
  const eventName = 'Haettu tapahtuma';
  const eventDescription = 'Haetun tapahtuma kuvaus';
  const filteredEventId = 'filtered-event-1';
  const placeOnlyEventsMock = fakeEvents(1, [
    {
      id: 'place-only-event-1',
      name: fakeLocalizedObject('Paikkahaun tapahtuma'),
      shortDescription: fakeLocalizedObject('Paikkahaun kuvaus'),
      description: fakeLocalizedObject('Paikkahaun kuvaus'),
    },
  ]);
  const filteredEventsMock = fakeEvents(1, [
    {
      id: filteredEventId,
      name: fakeLocalizedObject(eventName),
      shortDescription: fakeLocalizedObject(eventDescription),
      description: fakeLocalizedObject(eventDescription),
    },
  ]);

  const placeFilteredMocks = getApolloMocks().map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              location: places[0].id,
            },
          },
          result: {
            data: {
              events: placeOnlyEventsMock,
            },
          },
        }
      : mock
  );

  const combinedFilteredMocks = getApolloMocks().map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock.request,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              text: eventName,
              location: places[0].id,
            },
          },
          result: {
            data: {
              events: filteredEventsMock,
            },
          },
        }
      : mock
  );

  renderComponent({
    mocks: [...placeFilteredMocks, ...combinedFilteredMocks],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  // Select a place filter and verify URL updates
  const placesDropdownToggle = await screen.findByRole('combobox', {
    name: /Paikat./i,
  });
  await userEvent.click(placesDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: places[0].name!.fi! })
  );
  await userEvent.click(placesDropdownToggle);

  await waitFor(() =>
    expect(window.location.search).toContain(`places=${places[0].id}`)
  );

  // Type a multi-character search string and verify full value + URL updates
  const searchInput = await screen.findByRole('textbox', {
    name: /haku/i,
  });
  await userEvent.type(searchInput, eventName);
  expect(searchInput).toHaveValue(eventName);

  await waitFor(() => {
    const params = new URLSearchParams(window.location.search);
    expect(params.get('text')).toBe(eventName);
    expect(params.getAll('places')).toEqual([places[0].id]);
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  // Click event card and verify search params + returnPath are preserved
  const eventButtons = await screen.findAllByRole('button', {
    name: new RegExp(eventName, 'i'),
  });
  await userEvent.click(eventButtons[0]);

  await waitFor(() =>
    expect(window.location.pathname).toBe(
      `/fi/events/${filteredEventId}/summary`
    )
  );
  const summaryParams = new URLSearchParams(window.location.search);
  expect(summaryParams.get('text')).toBe(eventName);
  expect(summaryParams.getAll('places')).toEqual([places[0].id]);
  expect(summaryParams.get('returnPath')).toBe('/');
}, 20_000);

test('initializes text, places, and pastEventsYear filters from URL params', async () => {
  const searchText = 'Kuvataide';
  const targetYear = '2022';
  const hydratedEventName = 'URL-suodatettu tapahtuma';
  const hydratedEventsMock = fakeEvents(1, [
    {
      name: fakeLocalizedObject(hydratedEventName),
      shortDescription: fakeLocalizedObject('Kuvaus'),
    },
  ]);

  const hydratedMocks = getApolloMocks(Number(targetYear)).map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              text: searchText,
              location: `${places[0].id},${places[1].id}`,
            },
          },
          result: {
            data: {
              events: hydratedEventsMock,
            },
          },
        }
      : mock
  );

  const initialUrl =
    `/?text=${encodeURIComponent(searchText)}` +
    `&places=${places[0].id}&places=${places[1].id}&pastEventsYear=${targetYear}`;

  renderComponent({
    routes: [initialUrl],
    mocks: [
      ...hydratedMocks,
      createPastEventsMock({
        year: targetYear,
        isCurrentYear: false,
        events: hydratedEventsMock,
        variablesOverride: {
          text: searchText,
          location: `${places[0].id},${places[1].id}`,
        },
      }),
    ],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  const searchInput = await screen.findByRole('textbox', {
    name: /haku/i,
  });
  expect(searchInput).toHaveValue(searchText);

  const yearDropdownToggle = await screen.findByRole('combobox', {
    name: /Menneiden tapahtumien vuosi/i,
  });
  expect(yearDropdownToggle).toHaveTextContent(targetYear);

  const placesDropdownToggle = await screen.findByRole('combobox', {
    name: /Paikat./i,
  });
  await waitFor(() => {
    expect(placesDropdownToggle).toHaveTextContent(places[0].name!.fi!);
    expect(placesDropdownToggle).toHaveTextContent(places[1].name!.fi!);
  });

  expect(await screen.findAllByText(hydratedEventName)).not.toHaveLength(0);

  // Clearing text search removes text param from URL while preserving places
  await userEvent.clear(searchInput);
  await waitFor(() => {
    const params = new URLSearchParams(window.location.search);
    expect(params.has('text')).toBe(false);
    expect(params.getAll('places')).toEqual([places[0].id, places[1].id]);
  });
}, 20_000);

test('shows and preserves URL-selected place IDs that are not in profile places', async () => {
  const unknownPlaceId = 'tprek:unknown-123';
  const combinedLocation = `${places[0].id},${unknownPlaceId}`;

  const unknownPlaceMocks = getApolloMocks().map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              location: unknownPlaceId,
            },
          },
        }
      : mock
  );

  const combinedPlaceMocks = getApolloMocks().map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              location: combinedLocation,
            },
          },
        }
      : mock
  );

  const singleProfilePlaceMocks = getApolloMocks().map((mock) =>
    mock.request.query === EventsDocument
      ? {
          ...mock,
          request: {
            ...mock.request,
            variables: {
              ...mock.request.variables,
              location: places[0].id,
            },
          },
        }
      : mock
  );

  renderComponent({
    routes: [`/?places=${encodeURIComponent(unknownPlaceId)}`],
    mocks: [
      ...unknownPlaceMocks,
      ...combinedPlaceMocks,
      ...singleProfilePlaceMocks,
    ],
  });

  await waitFor(() =>
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
  );

  const placesDropdownToggle = await screen.findByRole('combobox', {
    name: /Paikat./i,
  });
  expect(placesDropdownToggle).toHaveTextContent(unknownPlaceId);

  // Adding a profile place preserves the unknown URL place ID
  await userEvent.click(placesDropdownToggle);
  await userEvent.click(
    await screen.findByRole('option', { name: places[0].name!.fi! })
  );

  await waitFor(() => {
    const params = new URLSearchParams(window.location.search);
    expect(params.getAll('places')).toEqual([places[0].id, unknownPlaceId]);
  });

  // Unselecting the unknown place removes it from URL while keeping the profile place
  await userEvent.click(
    await screen.findByRole('option', { name: unknownPlaceId })
  );

  await waitFor(() => {
    const params = new URLSearchParams(window.location.search);
    expect(params.getAll('places')).toEqual([places[0].id]);
  });
}, 20_000);
