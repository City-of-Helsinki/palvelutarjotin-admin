import { Notification } from 'hds-react';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router';

import { EnrolmentType, OCCURRENCE_URL_PARAMS } from './constants';
import EnrolmentDetails from './enrolmentDetails/EnrolmentDetails';
import EnrolmentQueueTable from './enrolmentTable/EnrolmentQueueTable';
import EnrolmentTable from './enrolmentTable/EnrolmentTable';
import OccurrenceInfo from './occurrenceInfo/OccurrenceInfo';
import styles from './occurrencePage.module.scss';
import BackButton from '../../common/components/backButton/BackButton';
import LoadingSpinner from '../../common/components/loadingSpinner/LoadingSpinner';
import { useNotificationsContext } from '../../common/components/notificationsContext/hooks/useNotificationsContext';
import {
  EnrolmentFieldsFragment,
  EventQueueEnrolmentFieldsFragment,
  useEventQuery,
  useEventQueueEnrolmentsQuery,
  useOccurrenceQuery,
} from '../../generated/graphql';
import useGoBack from '../../hooks/useGoBack';
import useLocale from '../../hooks/useLocale';
import useNavigate from '../../hooks/useNavigate';
import { useSearchParams } from '../../hooks/useQuery';
import Container from '../app/layout/Container';
import PageWrapper from '../app/layout/PageWrapper';
import { ROUTES } from '../app/routes/constants';
import ErrorPage from '../errorPage/ErrorPage';
import { getEventFields } from '../event/utils';
import ActiveOrganisationInfo from '../organisation/activeOrganisationInfo/ActiveOrganisationInfo';

type Params = {
  id: string;
  eventId: string;
  occurrenceId: string;
  enrolmentId?: string;
};

const OccurrenceDetailsPage: React.FC = () => {
  const { t } = useTranslation();
  const { addNotification } = useNotificationsContext();
  const { pushWithLocale } = useNavigate();
  const locale = useLocale();
  const { search } = useLocation();
  const { id, occurrenceId, enrolmentId } = useParams<Params>();
  const searchParams = useSearchParams();
  const enrolmentUpdated = Boolean(
    searchParams.get(OCCURRENCE_URL_PARAMS.ENROLMENT_UPDATED)
  );
  const { data: eventData, loading: loadingEvent } = useEventQuery({
    skip: !id,
    variables: { id: id!, include: ['keywords', 'location'] },
  });
  const goBack = useGoBack({
    defaultReturnPath: ROUTES.EVENT_SUMMARY.replace(':id', id ?? ''),
    pageQueryParams: Object.values(OCCURRENCE_URL_PARAMS),
  });

  const event = eventData?.event;
  const { organisationId, enrolmentType } = getEventFields(event, locale);
  const hasInternalEnrolment = enrolmentType === EnrolmentType.Internal;

  const {
    data: occurrenceData,
    loading: loadingOccurrence,
    refetch: refetchOccurrence,
  } = useOccurrenceQuery({
    skip: !occurrenceId,
    variables: { id: occurrenceId! },
  });
  const occurrence = occurrenceData?.occurrence;

  const {
    data: queuedEnrolmentsData,
    loading: loadingQueuedEnrolments,
    refetch: refetchQueueEnrolments,
  } = useEventQueueEnrolmentsQuery({
    skip: !event?.pEvent?.id,
    variables: { pEventId: event?.pEvent?.id, orderBy: 'enrolment_time' },
  });
  const queuedEnrolments =
    queuedEnrolmentsData?.eventQueueEnrolments?.edges.map(
      (e) => e?.node as EventQueueEnrolmentFieldsFragment
    ) ?? [];

  const goToOccurrenceDetails = () => {
    if (id && occurrenceId) {
      pushWithLocale({
        pathname: ROUTES.OCCURRENCE_DETAILS.replace(':id', id).replace(
          ':occurrenceId',
          occurrenceId
        ),
        search,
      });
    }
  };

  /**
   * Refetch the occurrence and the queued enrolments after an enrolment
   * has been modified. The callers fire-and-forget this, so it must never
   * reject: a failed refetch (e.g. permission denied) would otherwise become
   * an unhandled promise rejection. The GraphQL errors themselves are still
   * reported to Sentry by the Apollo error link.
   */
  const handleEnrolmentsModified = async () => {
    const results = await Promise.allSettled([
      refetchOccurrence(),
      refetchQueueEnrolments(),
    ]);
    if (results.some((result) => result.status === 'rejected')) {
      addNotification({
        type: 'error',
        label: t('occurrenceDetails.refetchEnrolmentsError'),
      });
    }
  };

  return (
    <PageWrapper title="occurrenceDetails.pageTitle">
      <LoadingSpinner isLoading={loadingEvent || loadingOccurrence}>
        {event && occurrence ? (
          <div className={styles.eventOccurrencePage}>
            <Container>
              <div>
                {enrolmentUpdated && (
                  <Notification
                    label={t('occurrenceDetails.enrolmentDetailsUpdated')}
                    type="success"
                  />
                )}
                <ActiveOrganisationInfo organisationId={organisationId} />

                <BackButton onClick={goBack}>{t('common.back')}</BackButton>

                <OccurrenceInfo event={event} occurrence={occurrence} />

                <div className={styles.divider} />

                {enrolmentId && id && occurrenceId ? (
                  <EnrolmentDetails
                    enrolmentId={enrolmentId}
                    occurrenceId={occurrenceId}
                    eventId={id}
                    onGoBackClick={goToOccurrenceDetails}
                    refetchOccurrence={refetchOccurrence}
                  />
                ) : hasInternalEnrolment ? (
                  <>
                    <EnrolmentTable
                      enrolments={occurrence.enrolments.edges.map(
                        (e) => e?.node as EnrolmentFieldsFragment
                      )}
                      occurrenceId={occurrenceId}
                      eventId={event.id}
                      seatsTaken={occurrence.seatsTaken || 0}
                      seatsRemaining={occurrence.remainingSeats}
                      onEnrolmentsModified={handleEnrolmentsModified}
                    />
                    <LoadingSpinner
                      isLoading={loadingQueuedEnrolments || !occurrenceId}
                    >
                      <EnrolmentQueueTable
                        enrolments={queuedEnrolments}
                        occurrenceId={occurrenceId!}
                        eventId={event.id}
                        onEnrolmentsModified={handleEnrolmentsModified}
                      />
                    </LoadingSpinner>
                  </>
                ) : null}
              </div>
            </Container>
          </div>
        ) : (
          <ErrorPage />
        )}
      </LoadingSpinner>
    </PageWrapper>
  );
};

export default OccurrenceDetailsPage;
