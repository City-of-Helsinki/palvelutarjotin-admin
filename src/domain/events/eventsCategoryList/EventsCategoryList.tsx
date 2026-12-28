import { Notification } from 'hds-react';
import * as React from 'react';

import LoadingSpinner from '../../../common/components/loadingSpinner/LoadingSpinner';
import { EventFieldsFragment } from '../../../generated/graphql';
import Events from './Events';
import styles from './eventsCategoryList.module.scss';
import EventsTitle from './EventsTitle';
import ShowMoreButton from './ShowMoreButton';

export interface EventsCategoryListProps {
  eventsCount?: number;
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  events: EventFieldsFragment[];
  onGoToEventSummaryPage: (id: string) => void;
  isLoading?: boolean;
  isLoadingMoreEvents: boolean;
  onFetchMoreEvents: () => Promise<void>;
  hasNextPage: boolean;
  notFoundText?: string;
  errorText?: string;
}

const EventsCategoryList: React.FC<EventsCategoryListProps> = ({
  eventsCount,
  title,
  subtitle,
  headerActions,
  events,
  onGoToEventSummaryPage,
  isLoading = false,
  isLoadingMoreEvents,
  onFetchMoreEvents,
  hasNextPage,
  notFoundText,
  errorText,
}) => {
  if (!events.length && !isLoading && !notFoundText && !errorText) {
    return null;
  }

  return (
    <section>
      <div className={styles.header}>
        <EventsTitle
          count={isLoading || errorText ? undefined : eventsCount}
          title={title}
        />
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        {headerActions && (
          <div className={styles.headerActions}>{headerActions}</div>
        )}
      </div>
      <div aria-busy={isLoading}>
        <LoadingSpinner isLoading={isLoading}>
          {errorText ? (
            <Notification label={errorText} type="error" />
          ) : events.length ? (
            <>
              <Events
                events={events}
                goToEventSummaryPage={onGoToEventSummaryPage}
              />
              {hasNextPage && (
                <ShowMoreButton
                  loading={isLoadingMoreEvents}
                  onClick={onFetchMoreEvents}
                />
              )}
            </>
          ) : (
            notFoundText && <p aria-live="polite">{notFoundText}</p>
          )}
        </LoadingSpinner>
      </div>
    </section>
  );
};

export default EventsCategoryList;
