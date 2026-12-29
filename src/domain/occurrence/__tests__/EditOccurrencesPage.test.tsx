import { MockedResponse } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { addDays, format } from 'date-fns';
import { GraphQLError } from 'graphql';
import * as React from 'react';
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  baseApolloMocks,
  eventId,
  getEditEnrolmentEndDaysMockResponse,
  getEventMockedResponse,
  getOccurrenceFormElement,
  placeId,
} from '../../../test/CreateOccurrencePageTestUtils';
import { fakeOccurrences } from '../../../utils/mockDataUtils';
import { renderWithRoute } from '../../../utils/testUtils';
import { DATE_FORMAT } from '../../../utils/time/format';
import { ROUTES } from '../../app/routes/constants';
import { PUBLICATION_STATUS } from '../../events/constants';
import EditOccurrencesPage from '../EditOccurrencesPage';
import { enrolmentEndDaysFormTestId } from '../enrolmentEndDaysFormPart/EnrolmentEndDaysFormPart';

const futureOccurrences = fakeOccurrences(1, [
  {
    placeId,
    startTime: '2021-06-10T10:00:00.000Z',
    endTime: '2021-06-10T11:00:00.000Z',
    cancelled: false,
  },
]);

const pastOccurrences = fakeOccurrences(1, [
  {
    placeId,
    startTime: '2021-04-01T10:00:00.000Z',
    endTime: '2021-04-01T11:00:00.000Z',
    cancelled: false,
  },
]);

const cancelledFutureOccurrences = fakeOccurrences(1, [
  {
    placeId,
    startTime: '2021-06-10T10:00:00.000Z',
    endTime: '2021-06-10T11:00:00.000Z',
    cancelled: true,
  },
]);

const renderComponent = ({ mocks = [] }: { mocks?: MockedResponse[] } = {}) => {
  return renderWithRoute(<EditOccurrencesPage />, {
    mocks: [...baseApolloMocks, ...mocks],
    routes: [ROUTES.EDIT_OCCURRENCES.replace(':id', eventId)],
    path: ROUTES.EDIT_OCCURRENCES,
  });
};

describe('EditOccurrencesPage', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2021-05-20T08:00:00.000Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(() => {
    vi.setSystemTime(vi.getRealSystemTime());
    vi.useRealTimers();
  });

  it('renders enrolmentEndDays editor for published internal events with upcoming occurrences', async () => {
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });

    renderComponent({ mocks: [eventMock] });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    expect(
      within(formSection).getByRole('heading', {
        name: 'Ilmoittautumisen sulkeutuminen',
      })
    ).toBeInTheDocument();

    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    expect(input).toHaveValue(2);

    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });
    expect(saveButton).toBeDisabled();
  });

  it('does not render enrolmentEndDays editor for external enrolment events', async () => {
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: null,
      enrolmentEndDays: null,
      externalEnrolmentUrl: 'https://example.org/enrol',
      occurrences: futureOccurrences,
    });

    renderComponent({ mocks: [eventMock] });

    await screen.findByRole('heading', {
      name: 'Muokkaa tapahtumakertojen tietoja',
    });
    expect(
      screen.queryByTestId(enrolmentEndDaysFormTestId)
    ).not.toBeInTheDocument();
  });

  it('does not render enrolmentEndDays editor for unenrollable events', async () => {
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: null,
      enrolmentEndDays: null,
      externalEnrolmentUrl: null,
      occurrences: futureOccurrences,
    });

    renderComponent({ mocks: [eventMock] });

    await screen.findByRole('heading', {
      name: 'Muokkaa tapahtumakertojen tietoja',
    });
    expect(
      screen.queryByTestId(enrolmentEndDaysFormTestId)
    ).not.toBeInTheDocument();
  });

  it('hides enrolmentEndDays editor when all occurrences are in the past or cancelled', async () => {
    const pastEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-03-01T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: pastOccurrences,
    });

    const { unmount } = renderComponent({ mocks: [pastEventMock] });

    await screen.findByRole('heading', {
      name: 'Muokkaa tapahtumakertojen tietoja',
    });
    expect(
      screen.queryByTestId(enrolmentEndDaysFormTestId)
    ).not.toBeInTheDocument();

    unmount();

    const cancelledEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: cancelledFutureOccurrences,
    });

    renderComponent({ mocks: [cancelledEventMock] });

    await screen.findByRole('heading', {
      name: 'Muokkaa tapahtumakertojen tietoja',
    });
    expect(
      screen.queryByTestId(enrolmentEndDaysFormTestId)
    ).not.toBeInTheDocument();
  });

  it('opens confirmation modal on Save and does not mutate if cancelled', async () => {
    const user = userEvent.setup();
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });
    const mutationCalled = vi.fn();
    const editMock: MockedResponse = {
      ...getEditEnrolmentEndDaysMockResponse({
        enrolmentEndDays: 5,
        occurrences: futureOccurrences,
      }),
      result: () => {
        mutationCalled();
        return getEditEnrolmentEndDaysMockResponse({
          enrolmentEndDays: 5,
          occurrences: futureOccurrences,
        }).result as Record<string, unknown>;
      },
    };

    renderComponent({ mocks: [eventMock, editMock] });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    await user.clear(input);
    await user.type(input, '5');
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Vahvista muutos')).toBeInTheDocument();
    expect(mutationCalled).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Peruuta' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(mutationCalled).not.toHaveBeenCalled();
    expect(input).toHaveValue(5);
    expect(saveButton).toBeEnabled();
  });

  it('updates enrolmentEndDays to 0 after confirmation and updates validation', async () => {
    const user = userEvent.setup();
    const enrolmentStart = new Date('2021-05-21T12:00:00');
    const initialEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: enrolmentStart.toISOString(),
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });
    const editMock = getEditEnrolmentEndDaysMockResponse({
      enrolmentEndDays: 0,
      occurrences: futureOccurrences,
    });
    const refetchedEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: enrolmentStart.toISOString(),
      enrolmentEndDays: 0,
      occurrences: futureOccurrences,
    });

    renderComponent({
      mocks: [initialEventMock, editMock, refetchedEventMock],
    });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    await user.clear(input);
    await user.type(input, '0');
    await user.click(saveButton);

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Tallenna muutos' })
    );

    await screen.findByText('Ilmoittautumisen sulkeutumisaika tallennettu');
    await waitFor(() => {
      expect(input).toHaveValue(0);
      expect(saveButton).toBeDisabled();
    });

    // Verify OccurrencesFormPart now validates against enrolmentEndDays = 0
    // (minimum allowed occurrence start is enrolmentStart itself: 21.5.2021 12:00)
    const dateInput = getOccurrenceFormElement('startDate')!;
    const startHoursInput = getOccurrenceFormElement('startHours')!;
    const startMinutesInput = getOccurrenceFormElement('startMinutes')!;

    await user.type(dateInput, format(enrolmentStart, DATE_FORMAT));
    await user.type(startHoursInput, '11');
    await user.type(startMinutesInput, '00');

    await screen.findByText(
      /Päivämäärän on oltava aikaisintaan 21\.5\.2021 12:00/i
    );

    // Increasing to 13:00 on the same day passes when enrolmentEndDays is 0
    await user.clear(startHoursInput);
    await user.type(startHoursInput, '13');
    await waitFor(() => {
      expect(
        screen.queryByText(
          /Päivämäärän on oltava aikaisintaan 21\.5\.2021 12:00/i
        )
      ).not.toBeInTheDocument();
    });
  });

  it('increases enrolmentEndDays and updates OccurrencesFormPart minimum date accordingly', async () => {
    const user = userEvent.setup();
    const enrolmentStart = new Date('2021-05-21T12:00:00');
    const initialEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: enrolmentStart.toISOString(),
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });
    const editMock = getEditEnrolmentEndDaysMockResponse({
      enrolmentEndDays: 5,
      occurrences: futureOccurrences,
    });
    const refetchedEventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: enrolmentStart.toISOString(),
      enrolmentEndDays: 5,
      occurrences: futureOccurrences,
    });

    renderComponent({
      mocks: [initialEventMock, editMock, refetchedEventMock],
    });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    await user.clear(input);
    await user.type(input, '5');
    await user.click(saveButton);

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Tallenna muutos' })
    );

    await screen.findByText('Ilmoittautumisen sulkeutumisaika tallennettu');
    await waitFor(() => {
      expect(input).toHaveValue(5);
      expect(saveButton).toBeDisabled();
    });

    // Minimum occurrence date is now 21.5.2021 + 5 days = 26.5.2021 12:00
    const dateInput = getOccurrenceFormElement('startDate')!;
    const startHoursInput = getOccurrenceFormElement('startHours')!;
    const startMinutesInput = getOccurrenceFormElement('startMinutes')!;

    await user.type(dateInput, format(addDays(enrolmentStart, 5), DATE_FORMAT));
    await user.type(startHoursInput, '11');
    await user.type(startMinutesInput, '00');

    await screen.findByText(
      /Päivämäärän on oltava aikaisintaan 26\.5\.2021 12:00/i
    );
  });

  it('validates empty, negative, non-integer, and out-of-range values without opening confirmation modal', async () => {
    const user = userEvent.setup();
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });

    renderComponent({ mocks: [eventMock] });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    // Empty
    await user.clear(input);
    await user.click(saveButton);
    await within(formSection).findByText('Tämä kenttä on pakollinen');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Negative
    await user.type(input, '-1');
    await user.click(saveButton);
    await within(formSection).findByText('Arvon tulee olla vähintään 0');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Non-integer
    await user.clear(input);
    await user.type(input, '1.5');
    await user.click(saveButton);
    await within(formSection).findByText('Arvon tulee olla kokonaisluku');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Exceeds PositiveSmallIntegerField max (32767)
    await user.clear(input);
    await user.type(input, '32768');
    await user.click(saveButton);
    await within(formSection).findByText('Arvon tulee olla enintään 32767');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows error toast and keeps entered value on GraphQL error', async () => {
    const user = userEvent.setup();
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });
    const errorMock: MockedResponse = {
      request: getEditEnrolmentEndDaysMockResponse({
        enrolmentEndDays: 4,
        occurrences: futureOccurrences,
      }).request,
      result: {
        errors: [new GraphQLError('Mutation failed')],
      },
    };

    renderComponent({ mocks: [eventMock, errorMock] });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    await user.clear(input);
    await user.type(input, '4');
    await user.click(saveButton);

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Tallenna muutos' })
    );

    await screen.findByText(
      'Ilmoittautumisen sulkeutumisajan tallentaminen epäonnistui'
    );
    expect(input).toHaveValue(4);
    expect(saveButton).toBeEnabled();
  });

  it('shows error toast and keeps entered value on non-200 response statusCode', async () => {
    const user = userEvent.setup();
    const eventMock = getEventMockedResponse({
      location: true,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
      enrolmentStart: '2021-05-21T12:00:00.000Z',
      enrolmentEndDays: 2,
      occurrences: futureOccurrences,
    });
    const badRequestMock = getEditEnrolmentEndDaysMockResponse({
      enrolmentEndDays: 4,
      statusCode: 400,
      occurrences: futureOccurrences,
    });

    renderComponent({ mocks: [eventMock, badRequestMock] });

    const formSection = await screen.findByTestId(enrolmentEndDaysFormTestId);
    const input = within(formSection).getByRole('spinbutton', {
      name: /Ilmoittautuminen sulkeutuu X päivää ennen tapahtuma-aikaa/i,
    });
    const saveButton = within(formSection).getByRole('button', {
      name: 'Tallenna tiedot',
    });

    await user.clear(input);
    await user.type(input, '4');
    await user.click(saveButton);

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Tallenna muutos' })
    );

    await screen.findByText(
      'Ilmoittautumisen sulkeutumisajan tallentaminen epäonnistui'
    );
    expect(input).toHaveValue(4);
    expect(saveButton).toBeEnabled();
  });
});
