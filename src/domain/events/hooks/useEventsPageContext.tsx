import React from 'react';
import { useSearchParams } from 'react-router';

import useDebounce from '../../../hooks/useDebounce';
import useOrganisationContext from '../../organisation/contextProviders/useOrganisationContext';
import {
  EVENTS_SEARCH_PLACES_PARAM,
  EVENTS_SEARCH_TEXT_PARAM,
} from '../constants';
import { parsePlacesParam } from '../utils';

/**
 * Manages the active search filters for the events listing page (search text,
 * selected places, and active organisation).
 *
 * The search text and selected places are stored directly in the page URL so
 * that providers keep their filters when opening an event and returning to the
 * list, reloading the page, or sharing a link.
 *
 * @protected Should only be called from EventsSearchProvider!
 */
export default function useEventsPageContext() {
  const [searchParams, setSearchParams] = useSearchParams();

  const inputValue = searchParams.get(EVENTS_SEARCH_TEXT_PARAM) ?? '';

  const placesKey = searchParams.getAll(EVENTS_SEARCH_PLACES_PARAM).join(',');
  const placeIds = React.useMemo(
    () => parsePlacesParam(placesKey ? placesKey.split(',') : []),
    [placesKey]
  );

  const setInputValue = React.useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) {
            next.set(EVENTS_SEARCH_TEXT_PARAM, value);
          } else {
            next.delete(EVENTS_SEARCH_TEXT_PARAM);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setPlaceIds = React.useCallback(
    (nextPlaceIds: string[]) => {
      const normalizedIds = parsePlacesParam(nextPlaceIds);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(EVENTS_SEARCH_PLACES_PARAM);
          normalizedIds.forEach((id) =>
            next.append(EVENTS_SEARCH_PLACES_PARAM, id)
          );
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const searchValue = useDebounce(inputValue, 100);

  const { activeOrganisation: selectedOrganisation } = useOrganisationContext();

  return {
    inputValue,
    setInputValue,
    placeIds,
    setPlaceIds,
    searchValue,
    selectedOrganisation,
  };
}
