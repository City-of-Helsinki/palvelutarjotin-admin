import { useTranslation } from 'react-i18next';

import EventsCategoryList, {
  EventsCategoryListProps,
} from '../eventsCategoryList/EventsCategoryList';
import { useEventsSearchQueryContext } from '../hooks/useEventsSearchQueryContext';
import PastEventsYearSelector from './PastEventsYearSelector';

export default function PastEventsList({
  goToEventSummaryPage,
}: {
  goToEventSummaryPage: EventsCategoryListProps['onGoToEventSummaryPage'];
}) {
  const { t } = useTranslation();
  const {
    pastEventsData,
    pastEventsError,
    loadingPastEvents,
    loadingMorePastEvents,
    fetchMorePastEvents,
    pastEventsHasNextPage,
    eventsWithPastOccurrences,
    eventsWithPastOccurrencesCount,
    pastEventsYear,
    pastEventsYearOptions,
    setPastEventsYear,
  } = useEventsSearchQueryContext();

  const hasPastEventsResponse = Boolean(pastEventsData?.events);
  const errorText = pastEventsError
    ? t('events.errorLoadPastEvents')
    : undefined;
  const notFoundText =
    !pastEventsError && hasPastEventsResponse
      ? t('events.textNoPastEventsForYear', {
          year: pastEventsYear,
        })
      : undefined;
  const eventsCount =
    !pastEventsError && hasPastEventsResponse
      ? (eventsWithPastOccurrencesCount ?? eventsWithPastOccurrences.length)
      : undefined;

  return (
    <EventsCategoryList
      eventsCount={eventsCount}
      title={t('events.titleEventsWithPastOccurrences')}
      subtitle={t('events.textPastEventsSortOrder')}
      headerActions={
        <PastEventsYearSelector
          options={pastEventsYearOptions}
          value={pastEventsYear}
          onChange={setPastEventsYear}
        />
      }
      events={eventsWithPastOccurrences}
      onGoToEventSummaryPage={goToEventSummaryPage}
      isLoading={loadingPastEvents}
      isLoadingMoreEvents={loadingMorePastEvents}
      onFetchMoreEvents={fetchMorePastEvents}
      hasNextPage={pastEventsHasNextPage}
      notFoundText={notFoundText}
      errorText={errorText}
    />
  );
}
