import { isPast } from 'date-fns';
import { Button, ButtonVariant } from 'hds-react';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { useDownloadEventsEnrolmentsCsvQuery } from '../../clients/apiReportClient/useReportClientQuery';
import BackButton from '../../common/components/backButton/BackButton';
import EditButton from '../../common/components/editButton/EditButton';
import EventSteps from '../../common/components/EventSteps/EventSteps';
import FormHelperText from '../../common/components/FormHelperText/FormHelperText';
import LoadingSpinner from '../../common/components/loadingSpinner/LoadingSpinner';
import ConfirmationModal from '../../common/components/modal/ConfirmationModal';
import { useNotificationsContext } from '../../common/components/notificationsContext/hooks/useNotificationsContext';
import {
  OccurrenceFieldsFragment,
  useCancelOccurrenceMutation,
  useDeleteOccurrenceMutation,
  useEventQuery,
} from '../../generated/graphql';
import useLocale from '../../hooks/useLocale';
import useNavigate from '../../hooks/useNavigate';
import getLocalizedString from '../../utils/getLocalizedString';
import useQueryStringWithReturnPath from '../../utils/useQueryStringWithReturnPath';
import Container from '../app/layout/Container';
import PageWrapper from '../app/layout/PageWrapper';
import { ROUTES } from '../app/routes/constants';
import ErrorPage from '../errorPage/ErrorPage';
import EventPreviewCard from '../event/eventPreviewCard/EventPreviewCard';
import { PUBLICATION_STATUS } from '../events/constants';
import { EnrolmentType } from '../occurrence/constants';
import { getEnrolmentType } from '../occurrence/utils';
import OccurrencesTableSummary from '../occurrences/occurrencesTableReadOnly/OccurrencesTableSummary';
import ActiveOrganisationInfo from '../organisation/activeOrganisationInfo/ActiveOrganisationInfo';
import EventPublish from './eventPublish/EventPublish';
import styles from './eventSummaryPage.module.scss';

const PAST_OCCURRENCE_AMOUNT = 4;
type Params = {
  id: string;
};

const EventSummaryPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { pushWithReturnPath, pushWithLocale } = useNavigate();
  const queryStringWithReturnPath = useQueryStringWithReturnPath();
  const { id: eventId } = useParams<Params>();
  const locale = useLocale();
  const lang = i18n.language;
  const [showAllPastEvents, setShowAllPastEvents] = React.useState(false);
  const [isExportEnrolmentsModalOpen, setIsExportEnrolmentsModalOpen] =
    React.useState(false);
  const [loadingOccurrences, setLoadingOccurrences] = React.useState<string[]>(
    []
  );
  const { addNotification } = useNotificationsContext();
  const {
    data: eventData,
    loading,
    refetch: refetchEventData,
  } = useEventQuery({
    skip: !eventId,
    variables: {
      id: eventId!,
      include: ['location', 'keywords', 'in_language'],
    },
  });

  const downloadEnrolmentsQuery = useDownloadEventsEnrolmentsCsvQuery(
    eventData?.event?.pEvent?.id
  );
  const [cancelOccurrence] = useCancelOccurrenceMutation();
  const [deleteOccurrence] = useDeleteOccurrenceMutation();

  const enrolmentType = eventData?.event && getEnrolmentType(eventData.event);
  const organisationId = eventData?.event?.pEvent?.organisation?.id || '';
  const isEventDraft =
    eventData?.event?.publicationStatus === PUBLICATION_STATUS.DRAFT;
  const isInternalEnrolment = enrolmentType === EnrolmentType.Internal;

  const occurrences =
    (eventData?.event?.pEvent?.occurrences?.edges.map(
      (edge) => edge?.node
    ) as OccurrenceFieldsFragment[]) || [];

  const comingOccurrences = occurrences.filter(
    (item) => !isPast(new Date(item.endTime))
  );
  const pastOccurrences = occurrences.filter((item) =>
    isPast(new Date(item.endTime))
  );

  const eventPreviewLink = eventId
    ? `/${lang}${ROUTES.EVENT_PREVIEW.replace(':id', eventId)}`
    : '#';

  const addLoadingOccurrence = (id: string) => {
    setLoadingOccurrences((ids) => [...ids, id]);
  };

  const deleteLoadingOccurrence = (occurrenceId: string) => {
    setLoadingOccurrences((ids) => ids.filter((id) => id !== occurrenceId));
  };

  const goToEventDetailsPage = () => {
    if (eventId) {
      pushWithReturnPath(ROUTES.EVENT_DETAILS.replace(':id', eventId));
    }
  };

  const goToCreateOccurrence = () => {
    if (eventId) {
      pushWithLocale(ROUTES.CREATE_OCCURRENCE.replace(':id', eventId));
    }
  };

  const copyEventToNewTemplate = () => {
    if (eventId) {
      pushWithReturnPath(ROUTES.COPY_EVENT.replace(':id', eventId));
    }
  };

  const goToHome = () => pushWithLocale(ROUTES.HOME);

  // Export CSV file from API reports view
  const downloadEnrolments = () => {
    if (downloadEnrolmentsQuery) {
      return downloadEnrolmentsQuery();
    }
  };

  const handleConfirmExportEnrolments = () => {
    setIsExportEnrolmentsModalOpen(false);
    void downloadEnrolments();
  };

  const getEditLink = () => {
    return eventId
      ? `/${lang}${ROUTES.EDIT_EVENT.replace(
          ':id',
          eventId
        )}${queryStringWithReturnPath}`
      : '#';
  };

  const handleCancelOccurrence = async (
    occurrence: OccurrenceFieldsFragment,
    message?: string
  ) => {
    try {
      addLoadingOccurrence(occurrence.id);
      await cancelOccurrence({
        variables: { input: { id: occurrence.id, reason: message } },
      });
      await refetchEventData();
      deleteLoadingOccurrence(occurrence.id);
      addNotification({
        type: 'success',
        label: t('occurrences.cancelSuccess'),
      });
    } catch (error) {
      deleteLoadingOccurrence(occurrence.id);
      addNotification({
        type: 'error',
        label: t('occurrences.cancelError'),
      });
      // eslint-disable-next-line no-console
      console.error('Failed to cancel occurrence', { error });
    }
  };

  const handleDeleteOccurrence = async (
    occurrence: OccurrenceFieldsFragment
  ) => {
    try {
      addLoadingOccurrence(occurrence.id);
      await deleteOccurrence({
        variables: { input: { id: occurrence.id } },
      });
      await refetchEventData();
      deleteLoadingOccurrence(occurrence.id);
      addNotification({
        type: 'success',
        label: t('occurrences.deleteSuccess'),
      });
    } catch (error) {
      deleteLoadingOccurrence(occurrence.id);
      addNotification({
        type: 'error',
        label: t('occurrences.deleteError'),
      });
      // eslint-disable-next-line no-console
      console.error('Failed to delete occurrence', { error });
    }
  };

  const editOccurrencesButtonLink = eventId
    ? isEventDraft
      ? `/${locale}${ROUTES.CREATE_OCCURRENCE.replace(':id', eventId)}`
      : `/${locale}${ROUTES.EDIT_OCCURRENCES.replace(':id', eventId)}`
    : '#';

  return (
    <PageWrapper title="occurrences.pageTitle">
      <LoadingSpinner isLoading={loading}>
        {eventData?.event ? (
          <Container>
            <div className={styles.eventSummaryPage}>
              <ActiveOrganisationInfo organisationId={organisationId} />
              {isEventDraft ? (
                <BackButton onClick={goToCreateOccurrence}>
                  {t('eventSummary.buttonBack')}
                </BackButton>
              ) : (
                <BackButton onClick={goToHome}>{t('common.leave')}</BackButton>
              )}

              <div className={styles.titleRow}>
                <h1>
                  {getLocalizedString(eventData.event?.name || {}, locale)}
                </h1>
                <Button
                  onClick={copyEventToNewTemplate}
                  variant={ButtonVariant.Secondary}
                >
                  {t('occurrences.buttonCloneEventDetails')}
                </Button>
                <Button
                  onClick={goToEventDetailsPage}
                  variant={ButtonVariant.Secondary}
                >
                  {t('occurrences.buttonEventDetails')}
                </Button>
              </div>
              {isEventDraft && (
                <div className={styles.stepsContainer}>
                  <EventSteps step={3} />
                </div>
              )}
              <div className={styles.summarySection}>
                <div className={styles.sectionTitleRow}>
                  <div>
                    <h2>{t('eventSummary.titleEventSummary')}</h2>
                    <FormHelperText
                      text={t('eventSummary.titleEventSummaryHelper')}
                    />
                  </div>
                  <EditButton
                    text={t('eventSummary.buttonEditBasicInfo')}
                    link={getEditLink()}
                  />
                </div>
                <EventPreviewCard
                  event={eventData.event}
                  link={eventPreviewLink}
                />
              </div>

              <div className={styles.summarySection}>
                {!isEventDraft && isInternalEnrolment && (
                  <div className={styles.exportEnrolmentsButtonRow}>
                    <Button
                      onClick={() => setIsExportEnrolmentsModalOpen(true)}
                      variant={ButtonVariant.Secondary}
                    >
                      {t('eventSummary.buttonExportEnrolments')}
                    </Button>
                    <ConfirmationModal
                      isOpen={isExportEnrolmentsModalOpen}
                      onConfirm={handleConfirmExportEnrolments}
                      confirmButtonText={t(
                        'eventSummary.exportEnrolmentsModal.buttonConfirm'
                      )}
                      title={t('eventSummary.exportEnrolmentsModal.title')}
                      toggleModal={() => setIsExportEnrolmentsModalOpen(false)}
                    >
                      <p>
                        {t(
                          'eventSummary.exportEnrolmentsModal.personalDataNotice'
                        )}
                      </p>
                      <p>
                        {t('eventSummary.exportEnrolmentsModal.gdprGuidance')}
                      </p>
                    </ConfirmationModal>
                  </div>
                )}
                <div className={styles.sectionTitleRow}>
                  <h2>
                    {t('occurrences.titleOccurrences')}{' '}
                    <span className={styles.count}>
                      {t('occurrences.count', {
                        count: comingOccurrences.length,
                      })}
                    </span>
                  </h2>
                  <EditButton
                    text={t('eventSummary.buttonEditOccurrences')}
                    link={editOccurrencesButtonLink}
                  />
                </div>
                {comingOccurrences.length ? (
                  <OccurrencesTableSummary
                    eventData={eventData}
                    occurrences={comingOccurrences}
                    onCancel={handleCancelOccurrence}
                    onDelete={handleDeleteOccurrence}
                    loadingOccurrences={loadingOccurrences}
                  />
                ) : (
                  <div>{t('occurrences.textNoComingOccurrences')}</div>
                )}
                {!!pastOccurrences.length && (
                  <>
                    <h2>
                      {t('occurrences.titlePastOccurrences')}{' '}
                      <span className={styles.count}>
                        {t('occurrences.count', {
                          count: pastOccurrences.length,
                        })}
                      </span>
                    </h2>
                    <OccurrencesTableSummary
                      loadingOccurrences={loadingOccurrences}
                      eventData={eventData}
                      occurrences={
                        showAllPastEvents
                          ? pastOccurrences
                          : pastOccurrences.slice(0, PAST_OCCURRENCE_AMOUNT)
                      }
                    />
                    {!showAllPastEvents &&
                      pastOccurrences.length > PAST_OCCURRENCE_AMOUNT && (
                        <div className={styles.showMoreButtonWrapper}>
                          <button
                            type="button"
                            className={styles.link}
                            onClick={() => setShowAllPastEvents(true)}
                          >
                            {t('occurrences.buttonShowMore')}
                          </button>
                        </div>
                      )}
                  </>
                )}
              </div>
              <EventPublish event={eventData?.event} />
            </div>
          </Container>
        ) : (
          <ErrorPage />
        )}
      </LoadingSpinner>
    </PageWrapper>
  );
};

export default EventSummaryPage;
