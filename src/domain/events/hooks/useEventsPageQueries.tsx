import useDraftEvents from './useDraftEvents';
import usePastEvents from './usePastEvents';
import useUpcomingEvents from './useUpcomingEvents';

/**
 * @protected Should only be called from EventsSearchQueryProvider!
 */
export default function useEventsPageQueries() {
  const {
    data: upcomingEventsData,
    error: upcomingEventsError,
    loading: loadingUpcomingEvents,
    isLoadingMore: isLoadingMoreUpcomingEvents,
    hasNextPage: upcomingEventsHasNextPage,
    fetchMore: fetchMoreUpcomingEvents,
  } = useUpcomingEvents();

  const {
    data: pastEventsData,
    error: pastEventsError,
    loading: loadingPastEvents,
    isLoadingMore: loadingMorePastEvents,
    fetchMore: fetchMorePastEvents,
    hasNextPage: pastEventsHasNextPage,
    pastEventsYear,
    pastEventsYearOptions,
    setPastEventsYear,
  } = usePastEvents();

  const {
    data: eventsWithoutOccurrencesData,
    error: eventsWithoutOccurrencesError,
    loading: loadingEventsWithoutOccurrences,
    isLoadingMore: loadingMoreEventsWithoutOccurrences,
    fetchMore: fetchMoreEventsWithoutOccurrences,
    hasNextPage: eventsWithoutOccurrencesHasNextPage,
  } = useDraftEvents();

  const eventsWithComingOccurrences = upcomingEventsData?.events?.data || [];
  const eventsWithComingOccurrencesCount =
    upcomingEventsData?.events?.meta.count;

  const eventsWithoutOccurrences =
    eventsWithoutOccurrencesData?.events?.data || [];
  const eventsWithoutOccurrencesCount =
    eventsWithoutOccurrencesData?.events?.meta.count;

  const eventsWithPastOccurrences = pastEventsData?.events?.data || [];
  const eventsWithPastOccurrencesCount = pastEventsData?.events?.meta.count;

  return {
    upcomingEventsData,
    upcomingEventsError,
    loadingUpcomingEvents,
    isLoadingMoreUpcomingEvents,
    upcomingEventsHasNextPage,
    fetchMoreUpcomingEvents,
    pastEventsData,
    pastEventsError,
    loadingPastEvents,
    loadingMorePastEvents,
    fetchMorePastEvents,
    pastEventsHasNextPage,
    eventsWithoutOccurrencesData,
    eventsWithoutOccurrencesError,
    loadingEventsWithoutOccurrences,
    loadingMoreEventsWithoutOccurrences,
    fetchMoreEventsWithoutOccurrences,
    eventsWithoutOccurrencesHasNextPage,
    eventsWithComingOccurrences,
    eventsWithComingOccurrencesCount,
    eventsWithoutOccurrences,
    eventsWithoutOccurrencesCount,
    eventsWithPastOccurrences,
    eventsWithPastOccurrencesCount,
    pastEventsYear,
    pastEventsYearOptions,
    setPastEventsYear,
  };
}
