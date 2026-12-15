import LoadingSpinner from '../../../common/components/loadingSpinner/LoadingSpinner';
import useNavigate from '../../../hooks/useNavigate';
import { ROUTES } from '../../app/routes/constants';
import { useEventsSearchQueryContext } from '../hooks/useEventsSearchQueryContext';
import DraftEventsList from './DraftEventsList';
import PastEventsList from './PastEventsList';
import UpcomingEventsList from './UpcomingEventsList';

export default function EventsSearchResults() {
  const { pushWithReturnPath } = useNavigate();
  const goToEventSummaryPage = (id: string) => {
    pushWithReturnPath(ROUTES.EVENT_SUMMARY.replace(':id', id));
  };

  const { loadingUpcomingEvents, loadingEventsWithoutOccurrences } =
    useEventsSearchQueryContext();

  const loadingEvents =
    loadingUpcomingEvents || loadingEventsWithoutOccurrences;

  return (
    <LoadingSpinner isLoading={loadingEvents}>
      <UpcomingEventsList goToEventSummaryPage={goToEventSummaryPage} />
      <DraftEventsList goToEventSummaryPage={goToEventSummaryPage} />
      <PastEventsList goToEventSummaryPage={goToEventSummaryPage} />
    </LoadingSpinner>
  );
}
