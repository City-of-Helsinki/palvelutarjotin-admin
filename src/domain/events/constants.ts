export const PAGE_SIZE = 5;

export const PAST_EVENTS_START_YEAR = 2020;

export const PAST_EVENTS_YEAR_PARAM = 'pastEventsYear';

export const EVENTS_SEARCH_TEXT_PARAM = 'text';

export const EVENTS_SEARCH_PLACES_PARAM = 'places';

export enum EVENT_SORT_KEYS {
  DURATION = 'duration',
  DURATION_DESC = '-duration',
  END_TIME = 'end_time',
  END_TIME_DESC = '-end_time',
  LAST_MODIFIED_TIME = 'last_modified_time',
  LAST_MODIFIED_TIME_DESC = '-last_modified_time',
  START_TIME = 'start_time',
  START_TIME_DESC = '-start_time',
}

export enum PUBLICATION_STATUS {
  PUBLIC = 'public',
  DRAFT = 'draft',
}
