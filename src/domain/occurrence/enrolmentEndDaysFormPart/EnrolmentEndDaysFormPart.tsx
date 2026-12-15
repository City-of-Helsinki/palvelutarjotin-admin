import { Field, Form, Formik, FormikHelpers } from 'formik';
import { Button } from 'hds-react';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';

import TextInputField from '../../../common/components/form/fields/TextInputField';
import ConfirmationModal from '../../../common/components/modal/ConfirmationModal';
import { VALIDATION_MESSAGE_KEYS } from '../../app/i18n/constants';
import styles from './enrolmentEndDaysFormPart.module.scss';

export const enrolmentEndDaysFormTestId = 'enrolment-end-days-form';

// Matches Django PositiveSmallIntegerField upper bound on PalvelutarjotinEvent.enrolment_end_days
const MAX_ENROLMENT_END_DAYS = 32767;

type EnrolmentEndDaysFormFields = {
  enrolmentEndDays: number | '';
};

type PendingSubmission = {
  value: number;
  resetForm: FormikHelpers<EnrolmentEndDaysFormFields>['resetForm'];
};

const validationSchema = Yup.object().shape({
  enrolmentEndDays: Yup.number()
    .typeError(VALIDATION_MESSAGE_KEYS.NUMBER_REQUIRED)
    .required(VALIDATION_MESSAGE_KEYS.NUMBER_REQUIRED)
    .integer(VALIDATION_MESSAGE_KEYS.NUMBER_INTEGER)
    .min(0, (param) => ({
      min: param.min,
      key: VALIDATION_MESSAGE_KEYS.NUMBER_MIN,
    }))
    .max(MAX_ENROLMENT_END_DAYS, (param) => ({
      max: param.max,
      key: VALIDATION_MESSAGE_KEYS.NUMBER_MAX,
    })),
});

interface Props {
  enrolmentEndDays: number | '';
  loading: boolean;
  onSubmit: (enrolmentEndDays: number) => Promise<void>;
}

const EnrolmentEndDaysFormPart: React.FC<Props> = ({
  enrolmentEndDays,
  loading,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [pendingSubmission, setPendingSubmission] =
    React.useState<PendingSubmission | null>(null);

  const initialValues = React.useMemo<EnrolmentEndDaysFormFields>(
    () => ({ enrolmentEndDays }),
    [enrolmentEndDays]
  );

  const handleFormSubmit = (
    values: EnrolmentEndDaysFormFields,
    { resetForm }: FormikHelpers<EnrolmentEndDaysFormFields>
  ) => {
    setPendingSubmission({
      value: Number(values.enrolmentEndDays),
      resetForm,
    });
  };

  const handleConfirmSave = async () => {
    if (!pendingSubmission) {
      return;
    }

    const { value, resetForm } = pendingSubmission;
    setPendingSubmission(null);

    try {
      await onSubmit(value);
      resetForm({ values: { enrolmentEndDays: value } });
    } catch {
      // Error notification and logging are handled by the parent page
    }
  };

  return (
    <section
      className={styles.enrolmentEndDaysFormPart}
      data-testid={enrolmentEndDaysFormTestId}
    >
      <h2>{t('editOccurrencesPage.enrolmentEndDays.title')}</h2>
      <Formik<EnrolmentEndDaysFormFields>
        initialValues={initialValues}
        enableReinitialize
        validationSchema={validationSchema}
        onSubmit={handleFormSubmit}
      >
        {({ dirty }) => (
          <Form noValidate>
            <div className={styles.inputWrapper}>
              <Field
                required
                label={t('eventForm.basicInfo.labelEnrolmentEndDays')}
                helperText={t(
                  'editOccurrencesPage.enrolmentEndDays.helperText'
                )}
                name="enrolmentEndDays"
                component={TextInputField}
                type="number"
                min={0}
                max={MAX_ENROLMENT_END_DAYS}
                step={1}
                disabled={loading}
              />
            </div>
            <div className={styles.submitButtonWrapper}>
              <Button type="submit" disabled={loading || !dirty}>
                {t('eventForm.buttonSave')}
              </Button>
            </div>
          </Form>
        )}
      </Formik>
      <ConfirmationModal
        isOpen={pendingSubmission !== null}
        title={t('editOccurrencesPage.enrolmentEndDays.confirmModal.title')}
        confirmButtonText={t(
          'editOccurrencesPage.enrolmentEndDays.confirmModal.confirmButton'
        )}
        onConfirm={() => {
          void handleConfirmSave();
        }}
        toggleModal={() => setPendingSubmission(null)}
      >
        <p>{t('editOccurrencesPage.enrolmentEndDays.confirmModal.text')}</p>
      </ConfirmationModal>
    </section>
  );
};

export default EnrolmentEndDaysFormPart;
