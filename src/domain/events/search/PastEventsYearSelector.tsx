import { Select } from 'hds-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

import useLocale from '../../../hooks/useLocale';
import { SelectOption } from '../types';

export type PastEventsYearSelectorProps = {
  onChange: (year: string) => void;
  options: SelectOption[];
  value: string;
};

function PastEventsYearSelector({
  onChange,
  options,
  value,
}: Readonly<PastEventsYearSelectorProps>): React.ReactElement<PastEventsYearSelectorProps> {
  const { t } = useTranslation();
  const locale = useLocale();

  const selectedOption =
    options.find((option) => option.value === value) ?? options[0];

  const handleChange = (selectedOptions: SelectOption[]) => {
    const nextYear = selectedOptions[0]?.value;
    if (nextYear) {
      onChange(nextYear);
    }
  };

  return (
    <Select
      id="past-events-year-selector"
      multiSelect={false}
      clearable={false}
      value={selectedOption ? [selectedOption] : []}
      options={options}
      onChange={handleChange}
      texts={{
        label: t('events.pastEventsYearFilter.label'),
        language: locale,
      }}
    />
  );
}

export default PastEventsYearSelector;
