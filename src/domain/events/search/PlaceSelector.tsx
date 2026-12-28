import { Select } from 'hds-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

import useLocale from '../../../hooks/useLocale';
import useProfilePlaces from '../../../hooks/useProfilePlaces';
import getLocalizedString from '../../../utils/getLocalizedString';
import { SelectOption } from '../types';

export type PlaceSelectorProps = {
  clearable?: boolean;
  onChange: (selectedPlaceIds: string[]) => void;
  value: string[];
};

function PlaceSelector({
  clearable,
  onChange,
  value,
}: Readonly<PlaceSelectorProps>): React.ReactElement<PlaceSelectorProps> {
  const { t } = useTranslation();
  const locale = useLocale();
  const { places } = useProfilePlaces();

  const { placeOptions, selectedOptions } = React.useMemo(() => {
    const profileOptions: SelectOption[] = places
      ? places.map(
          (place): SelectOption => ({
            label: getLocalizedString(place.name, locale),
            value: place.id ?? '',
          })
        )
      : [];
    const profileOptionById = new Map(
      profileOptions.map((option) => [option.value, option])
    );
    const fallbackOptions: SelectOption[] = value
      .filter((id) => !profileOptionById.has(id))
      .map((id) => ({ label: id, value: id }));

    return {
      placeOptions: [...profileOptions, ...fallbackOptions],
      selectedOptions: value.map(
        (id) => profileOptionById.get(id) ?? { label: id, value: id }
      ),
    };
  }, [places, locale, value]);

  const handleChange = (selected: SelectOption[]) => {
    onChange(selected.map((option) => option.value));
  };

  return (
    <Select
      value={selectedOptions}
      multiSelect
      texts={{
        assistive: t('events.search.helperPlaces'),
        clearButtonAriaLabel_multiple: t(
          'events.search.placesClearButtonAriaLabel'
        ),
        clearButtonAriaLabel_one: t('events.search.placesClearButtonAriaLabel'),
        label: t('events.search.labelPlaces'),
        language: locale,
        placeholder: t('events.search.placeholderPlaces'),
      }}
      clearable={clearable}
      onChange={handleChange}
      options={placeOptions}
    />
  );
}

export default PlaceSelector;
