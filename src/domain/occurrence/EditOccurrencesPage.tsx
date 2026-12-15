import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import BackButton from '../../common/components/backButton/BackButton';
import LoadingSpinner from '../../common/components/loadingSpinner/LoadingSpinner';
import { useNotificationsContext } from '../../common/components/notificationsContext/hooks/useNotificationsContext';
import {
  useAddOccurrenceMutation,
  useEditEventMutation,
} from '../../generated/graphql';
import useLocale from '../../hooks/useLocale';
import useNavigate from '../../hooks/useNavigate';
import { isTestEnv } from '../../utils/envUtils';
import Container from '../app/layout/Container';
import PageWrapper from '../app/layout/PageWrapper';
import { ROUTES } from '../app/routes/constants';
import ErrorPage from '../errorPage/ErrorPage';
import {
  BOOKABLE_TO_SCHOOL_LOCATION_ID,
  VIRTUAL_EVENT_LOCATION_ID,
} from '../event/constants';
import { getEventFields } from '../event/utils';
import { EnrolmentType } from './constants';
import styles from './editOccurrencesPage.module.scss';
import EnrolmentEndDaysFormPart from './enrolmentEndDaysFormPart/EnrolmentEndDaysFormPart';
import OccurrencesFormPart from './occurrencesFormPart/OccurrencesFormPart';
import {
  getEditEnrolmentEndDaysPayload,
  getEnrolmentType,
  hasUpcomingOccurrences,
  useBaseEventQuery,
} from './utils';

type Params = {
  id: string;
};

const EditOccurrencesPage: React.FC = () => {
  const { id: eventId } = useParams<Params>();
  const { pushWithLocale } = useNavigate();
  const { t } = useTranslation();
  const locale = useLocale();
  const { addNotification } = useNotificationsContext();

  const {
    data: eventData,
    loading: loadingEvent,
    refetch: refetchEvent,
  } = useBaseEventQuery({
    skip: !eventId,
    variables: { id: eventId! },
    fetchPolicy: 'network-only',
  });
  const event = eventData?.event;

  const [createOccurrence, { loading: addOccurrenceLoading }] =
    useAddOccurrenceMutation();
  const [editEvent, { loading: editEventLoading }] = useEditEventMutation();

  const goToEventSummaryPage = () => {
    if (eventId) {
      pushWithLocale(ROUTES.EVENT_SUMMARY.replace(':id', eventId));
    }
  };

  const handleSaveEnrolmentEndDays = async (newEnrolmentEndDays: number) => {
    if (!event) {
      return;
    }

    try {
      const result = await editEvent({
        // Do not modify cache because EditEvent does not return all Event fields (e.g. location, venue)
        fetchPolicy: 'no-cache',
        variables: {
          event: getEditEnrolmentEndDaysPayload({
            event,
            enrolmentEndDays: newEnrolmentEndDays,
          }),
        },
      });

      const statusCode = result.data?.updateEventMutation?.response?.statusCode;
      if (statusCode !== 200) {
        throw new Error(`Unexpected status code: ${statusCode}`);
      }

      await refetchEvent();
      addNotification({
        type: 'success',
        label: t('editOccurrencesPage.enrolmentEndDays.saveSuccess'),
      });
    } catch (error) {
      addNotification({
        type: 'error',
        label: t('editOccurrencesPage.enrolmentEndDays.saveError'),
      });
      if (!isTestEnv()) {
        // eslint-disable-next-line no-console
        console.error('Failed to update enrolmentEndDays', { error });
      }
      throw error;
    }
  };

  const { eventName } = getEventFields(event, locale);
  const enrolmentType = event ? getEnrolmentType(event) : null;
  const enrolmentEndDays = event?.pEvent.enrolmentEndDays ?? 0;
  const enrolmentStart = event?.pEvent.enrolmentStart;
  const isVirtual = event?.location?.id === VIRTUAL_EVENT_LOCATION_ID;
  const isBookable = event?.location?.id === BOOKABLE_TO_SCHOOL_LOCATION_ID;
  const location = event?.location?.id ?? EnrolmentType.Internal;
  const showEnrolmentEndDaysEditor =
    enrolmentType === EnrolmentType.Internal &&
    Boolean(event && hasUpcomingOccurrences(event));

  return (
    <PageWrapper title={t('editOccurrencesPage.titleEditOccurrences')}>
      <LoadingSpinner isLoading={loadingEvent} hasPadding={false}>
        <Container>
          <BackButton onClick={goToEventSummaryPage}>
            {t('common.back')}
          </BackButton>
          {eventData?.event ? (
            <div className={styles.editOccurrencesPage}>
              <div className={styles.headerContainer}>
                <h1>{eventName}</h1>
              </div>
              {showEnrolmentEndDaysEditor && (
                <EnrolmentEndDaysFormPart
                  enrolmentEndDays={
                    eventData.event.pEvent.enrolmentEndDays ?? ''
                  }
                  loading={editEventLoading}
                  onSubmit={handleSaveEnrolmentEndDays}
                />
              )}
              {enrolmentType && (
                <OccurrencesFormPart
                  title={t('editOccurrencesPage.titleEditOccurrences')}
                  createOccurrence={createOccurrence}
                  eventData={eventData}
                  enrolmentEndDays={enrolmentEndDays}
                  enrolmentStart={
                    enrolmentStart ? new Date(enrolmentStart) : null
                  }
                  enrolmentType={enrolmentType}
                  isVirtual={isVirtual}
                  isBookable={isBookable}
                  location={location}
                  disabled={addOccurrenceLoading || editEventLoading}
                />
              )}
            </div>
          ) : (
            <ErrorPage />
          )}
        </Container>
      </LoadingSpinner>
    </PageWrapper>
  );
};

export default EditOccurrencesPage;
