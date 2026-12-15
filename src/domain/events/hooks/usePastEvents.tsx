import React from 'react';
import { useSearchParams } from 'react-router';

import {
  EVENT_SORT_KEYS,
  PAST_EVENTS_YEAR_PARAM,
  PUBLICATION_STATUS,
} from '../constants';
import {
  getPastEventsDateRange,
  getPastEventsYearOptions,
  parsePastEventsYearParam,
  useEventsQueryHelper,
} from '../utils';
import useEventsQueryBaseVariables from './useEventsQueryBaseVariables';

export default function usePastEvents() {
  const currentYear = new Date().getFullYear();
  const [searchParams, setSearchParams] = useSearchParams();

  const pastEventsYear = parsePastEventsYearParam(
    searchParams.get(PAST_EVENTS_YEAR_PARAM),
    currentYear
  );

  const pastEventsYearOptions = React.useMemo(
    () => getPastEventsYearOptions(currentYear),
    [currentYear]
  );

  const handlePastEventsYearChange = React.useCallback(
    (year: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set(PAST_EVENTS_YEAR_PARAM, year);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const baseVariables = useEventsQueryBaseVariables();
  const { start, end } = getPastEventsDateRange(pastEventsYear, currentYear);

  const queryResult = useEventsQueryHelper({
    skip: !baseVariables.publisher,
    variables: {
      ...baseVariables,
      sort: EVENT_SORT_KEYS.START_TIME_DESC,
      start,
      end,
      publicationStatus: PUBLICATION_STATUS.PUBLIC,
    },
  });

  return {
    ...queryResult,
    pastEventsYear,
    pastEventsYearOptions,
    setPastEventsYear: handlePastEventsYearChange,
  };
}
