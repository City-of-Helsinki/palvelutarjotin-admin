import { QueryHookOptions } from '@apollo/client';
import * as React from 'react';
import { useTranslation } from 'react-i18next';

import { useNotificationsContext } from '../../common/components/notificationsContext/hooks/useNotificationsContext';
import {
  EventsQuery,
  EventsQueryVariables,
  useEventsQuery,
} from '../../generated/graphql';
import getPageNumberFromUrl from '../../utils/getPageNumberFromUrl';
import { PAST_EVENTS_START_YEAR } from './constants';
import { SelectOption } from './types';

export const useEventsQueryHelper = ({
  skip,
  variables,
}: QueryHookOptions<EventsQuery, EventsQueryVariables>) => {
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const { t } = useTranslation();
  const { addNotification } = useNotificationsContext();

  const {
    fetchMore: fetchMoreEvents,
    data,
    ...helpers
  } = useEventsQuery({
    skip,
    variables: variables,
  });

  const nextPage = React.useMemo(() => {
    const nextUrl = data?.events?.meta.next;
    return nextUrl ? getPageNumberFromUrl(nextUrl) : null;
  }, [data]);

  const hasNextPage = Boolean(nextPage);

  const fetchMore = async () => {
    if (nextPage) {
      try {
        setIsLoadingMore(true);
        await fetchMoreEvents({
          variables: {
            page: nextPage,
          },
        });
        setIsLoadingMore(false);
      } catch (error) {
        addNotification({
          label: t('events.errorFetchMoreEvents'),
          type: 'error',
        });
        setIsLoadingMore(false);
        // eslint-disable-next-line no-console
        console.error('Failed to fetch more events', { error });
      }
    }
  };

  return { data, fetchMore, isLoadingMore, hasNextPage, ...helpers };
};

export const getPastEventsYearOptions = (
  currentYear: number,
  startYear = PAST_EVENTS_START_YEAR
): SelectOption[] => {
  const minYear = Math.min(startYear, currentYear);
  const options: SelectOption[] = [];

  for (let year = currentYear; year >= minYear; year -= 1) {
    const yearString = String(year);
    options.push({ label: yearString, value: yearString });
  }

  return options;
};

export const parsePastEventsYearParam = (
  paramValue: string | null,
  currentYear: number,
  startYear = PAST_EVENTS_START_YEAR
): string => {
  if (!paramValue || !/^\d{4}$/.test(paramValue)) {
    return String(currentYear);
  }

  const parsedYear = Number(paramValue);
  const minYear = Math.min(startYear, currentYear);

  if (parsedYear < minYear || parsedYear > currentYear) {
    return String(currentYear);
  }

  return paramValue;
};

export const getPastEventsDateRange = (
  year: string,
  currentYear: number
): { start: string; end: string } => {
  if (Number(year) === currentYear) {
    return { start: `${year}-01-01`, end: 'now' };
  }

  return { start: `${year}-01-01`, end: `${year}-12-31` };
};

export const parsePlacesParam = (values: string[]): string[] =>
  Array.from(
    new Set(
      values
        .flatMap((value) => value.split(','))
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
