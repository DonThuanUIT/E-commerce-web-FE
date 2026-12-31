import { LanguagePicker } from '../../../shared/i18n/languagePicker';
import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import { useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  QrCode,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Truck,
  Undo2,
} from 'lucide-react';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import {
  formatVND,
  formatVndInput,
  stripVndInput,
} from '../../../shared/utils/formatters';
import {
  useAdminSystemSettings,
  useUpdateSystemSettings,
} from '../hooks/useSystemSettings';
import type {
  SystemSettings,
  SystemSettingsFormErrors,
  SystemSettingsFormValues,
  UpdateSystemSettingsPayload,
} from '../types/systemSettingsType';
import {
  SYSTEM_SETTINGS_LIMITS,
  calculateShippingFee,
  hasSystemSettingsChanges,
  toSystemSettingsFormValues,
  toUpdateSystemSettingsPayload,
  validateSystemSettingsForm,
} from '../utils/systemSettingsHelpers';

/** Sample order subtotals used to preview the shipping policy being edited. */
const PREVIEW_SUBTOTALS = [199_000, 499_000, 1_200_000];

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

interface SystemSettingsManagementProps {
  /** Whether the staff member holds `settings:write`; otherwise the form is read-only. */
  canWrite: boolean;
}

/**
 * Admin screen for the store's shipping fee, return window and payment settings
 * (US-40). Loads the effective values, lets administrators with `settings:write`
 * edit and save them, and explains that changes apply to orders placed afterwards.
 *
 * @param {SystemSettingsManagementProps} props - Component props.
 * @returns {JSX.Element} The settings workspace.
 */
export function SystemSettingsManagement({
  canWrite,
}: SystemSettingsManagementProps) {
  const settingsQuery = useAdminSystemSettings();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const saved = settingsQuery.data;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-neutral-900">
            <Settings className="h-6 w-6 text-neutral-800" />
            <span>{msg('System settings')}</span>
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {msg('Shipping fees, return window and payments')}
          </p>
        </div>
        {saved?.updatedAt && (
          <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
            <Clock className="h-3.5 w-3.5" />
            {msg('Last updated')} {formatDateTime(saved.updatedAt)}
          </p>
        )}
      </header>
      <LanguagePicker settings />

      {!canWrite && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {msg('Read only. You need')} <code>settings:write</code>{' '}
            {msg('to change settings.')}
          </span>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline underline-offset-2"
          >
            {msg('Close')}
          </button>
        </div>
      )}

      {settingsQuery.isLoading ? (
        <SettingsSkeleton />
      ) : settingsQuery.isError || !saved ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-white p-10 text-center">
          <AlertTriangle className="h-6 w-6 text-rose-600" />
          <p className="text-sm text-neutral-700">
            {settingsQuery.error instanceof Error
              ? settingsQuery.error.message
              : msg('Could not load settings.')}
          </p>
          <button
            type="button"
            onClick={() => void settingsQuery.refetch()}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            {msg('Retry')}
          </button>
        </div>
      ) : (
        // Remounting on each save resets the form to the values the server stored.
        <SystemSettingsForm
          key={saved.updatedAt ?? 'initial'}
          saved={saved}
          canWrite={canWrite}
          onFeedback={setFeedback}
        />
      )}
    </div>
  );
}

interface SystemSettingsFormProps {
  /** Settings last loaded from the server; the form starts from these values. */
  saved: SystemSettings;
  /** Whether inputs and actions are enabled. */
  canWrite: boolean;
  /** Reports the outcome of a save, or null to clear the previous message. */
  onFeedback: (feedback: Feedback | null) => void;
}

/**
 * Editable settings form with client-side validation, server field errors,
 * undo and a live preview of the shipping policy.
 *
 * @param {SystemSettingsFormProps} props - Component props.
 * @returns {JSX.Element} The form.
 */
function SystemSettingsForm({
  saved,
  canWrite,
  onFeedback,
}: SystemSettingsFormProps) {
  const [values, setValues] = useState<SystemSettingsFormValues>(() =>
    toSystemSettingsFormValues(saved),
  );
  const [errors, setErrors] = useState<SystemSettingsFormErrors>({});
  const updateMutation = useUpdateSystemSettings();

  const dirty = hasSystemSettingsChanges(values, saved);
  const disabled = !canWrite || updateMutation.isPending;
  const previewSettings = previewPolicy(values, saved);
  const gateway = saved.paymentGateway;

  /**
   * Updates one form value and clears that field's error.
   *
   * @param {K} field - Field being edited.
   * @param {SystemSettingsFormValues[K]} value - New value.
   * @returns {void}
   */
  function setField<K extends keyof SystemSettingsFormValues>(
    field: K,
    value: SystemSettingsFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  /**
   * Restores the last saved values and clears validation messages.
   *
   * @returns {void}
   */
  function handleUndo() {
    setValues(toSystemSettingsFormValues(saved));
    setErrors({});
    onFeedback(null);
  }

  /**
   * Validates and saves the form; server field errors are shown on their inputs.
   *
   * @param {FormEvent<HTMLFormElement>} event - Submit event.
   * @returns {void}
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !dirty) return;
    const validation = validateSystemSettingsForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      onFeedback({
        type: 'error',
        message: msg('Check the values entered.'),
      });
      return;
    }
    onFeedback(null);
    updateMutation.mutate(toUpdateSystemSettingsPayload(values), {
      onSuccess: () =>
        onFeedback({
          type: 'success',
          message: msg('Settings saved. Existing orders are unchanged.'),
        }),
      onError: (error) => {
        if (error instanceof ApiRequestError && error.fieldErrors.length > 0) {
          setErrors(serverFieldErrors(error));
        }
        onFeedback({
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : msg('Could not save settings.'),
        });
      },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 gap-6 xl:grid-cols-3"
    >
      <div className="space-y-6 xl:col-span-2">
        <SettingsSection
          icon={<Truck className="h-5 w-5" />}
          title={msg('Shipping')}
          description={msg('Standard domestic shipping fee.')}
        >
          <NumberField
            id="defaultShippingFee"
            label={msg('Default shipping fee')}
            unit="VND"
            hint={msg('Enter 0 for free shipping on all orders.')}
            value={values.defaultShippingFee}
            error={errors.defaultShippingFee}
            disabled={disabled}
            max={SYSTEM_SETTINGS_LIMITS.defaultShippingFee.max}
            onChange={(value) => setField('defaultShippingFee', value)}
          />
          <NumberField
            id="freeShippingThreshold"
            label={msg('Free shipping from')}
            unit="VND"
            hint={msg(
              'Based on subtotal before discounts. Enter 0 to disable.',
            )}
            value={values.freeShippingThreshold}
            error={errors.freeShippingThreshold}
            disabled={disabled}
            max={SYSTEM_SETTINGS_LIMITS.freeShippingThreshold.max}
            onChange={(value) => setField('freeShippingThreshold', value)}
          />
        </SettingsSection>

        <SettingsSection
          icon={<RotateCcw className="h-5 w-5" />}
          title={msg('Return policy')}
          description={msg('Time allowed for return requests.')}
        >
          <NumberField
            id="returnWindowDays"
            label={msg('Return window')}
            unit={msg('days')}
            hint={msg(
              'Delivered orders automatically complete when the window ends.',
            )}
            value={values.returnWindowDays}
            error={errors.returnWindowDays}
            disabled={disabled}
            max={SYSTEM_SETTINGS_LIMITS.returnWindowDays.max}
            onChange={(value) => setField('returnWindowDays', value)}
          />
        </SettingsSection>

        <SettingsSection
          icon={<CreditCard className="h-5 w-5" />}
          title={msg('Payment gateway')}
          description={msg('Online QR payment')}
        >
          <div className="sm:col-span-2">
            <div className="flex items-start justify-between gap-4 rounded-lg border border-neutral-200 p-4">
              <div className="flex items-start gap-3">
                <QrCode className="mt-0.5 h-5 w-5 text-neutral-700" />
                <div>
                  <p
                    id="qrPaymentEnabled-label"
                    className="text-sm font-medium text-neutral-900"
                  >
                    {msg('QR payment (')}
                    {gateway.provider === 'SEPAY_SANDBOX'
                      ? msg('SePay Sandbox')
                      : gateway.provider}
                    )
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {msg(
                      'When disabled, customers cannot start new QR payments.',
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={values.qrPaymentEnabled}
                aria-labelledby="qrPaymentEnabled-label"
                disabled={disabled}
                onClick={() =>
                  setField('qrPaymentEnabled', !values.qrPaymentEnabled)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                  values.qrPaymentEnabled ? 'bg-neutral-900' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    values.qrPaymentEnabled
                      ? 'translate-x-5'
                      : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            <GatewayStatus
              credentialsConfigured={gateway.credentialsConfigured}
              qrEnabled={values.qrPaymentEnabled}
            />
          </div>
          <NumberField
            id="orderReservationMinutes"
            label={msg('Payment reservation time')}
            unit={msg('minutes')}
            hint={msg(
              'Applies only to orders with QR codes. Unpaid orders expire and stock is released.',
            )}
            value={values.orderReservationMinutes}
            error={errors.orderReservationMinutes}
            disabled={disabled}
            max={SYSTEM_SETTINGS_LIMITS.orderReservationMinutes.max}
            onChange={(value) => setField('orderReservationMinutes', value)}
          />
        </SettingsSection>
      </div>

      <aside className="space-y-6">
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-neutral-900">
            {msg('Shipping preview')}
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            {msg('New orders using the values entered.')}
          </p>
          <ul className="mt-4 divide-y divide-neutral-100 text-sm">
            {PREVIEW_SUBTOTALS.map((subtotal) => {
              const fee = calculateShippingFee(subtotal, previewSettings);
              return (
                <li
                  key={subtotal}
                  className="flex items-center justify-between py-2"
                >
                  <span className="text-neutral-600">
                    {msg('Order')} {formatVND(subtotal)}
                  </span>
                  <span
                    className={`font-medium ${fee === 0 ? 'text-emerald-700' : 'text-neutral-900'}`}
                  >
                    {fee === 0 ? msg('Free') : formatVND(fee)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 text-xs text-neutral-600">
          <p className="flex items-center gap-2 font-semibold text-neutral-800">
            <ShieldCheck className="h-4 w-4" />{' '}
            {msg('Before changing settings')}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              {msg('Existing orders keep their fees and reservation times.')}
            </li>
            <li>{msg('Changes are recorded in the audit log.')}</li>
            <li>{msg('Gateway credentials are managed on the server.')}</li>
          </ul>
        </section>

        {canWrite && (
          <div className="sticky bottom-4 flex gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!dirty || updateMutation.isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg whitespace-nowrap border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Undo2 className="h-4 w-4" />
              {msg('Undo')}
            </button>
            <button
              type="submit"
              disabled={!dirty || updateMutation.isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg whitespace-nowrap bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {updateMutation.isPending ? msg('Saving…') : msg('Save changes')}
            </button>
          </div>
        )}
      </aside>
    </form>
  );
}

interface SettingsSectionProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

/**
 * Card grouping related settings under a heading.
 *
 * @param {SettingsSectionProps} props - Icon, heading, description and fields.
 * @returns {JSX.Element} The section card.
 */
function SettingsSection({
  icon,
  title,
  description,
  children,
}: SettingsSectionProps) {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white">
      <div className="flex items-start gap-3 border-b border-neutral-100 px-5 py-4">
        <span className="mt-0.5 text-neutral-700">{icon}</span>
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
          <p className="mt-0.5 text-xs text-neutral-500">{description}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

interface NumberFieldProps {
  id: keyof UpdateSystemSettingsPayload;
  label: string;
  unit: string;
  hint: string;
  value: string;
  error?: string;
  disabled: boolean;
  max: number;
  onChange: (value: string) => void;
}

/**
 * Labelled whole-number input with a unit suffix, hint and error message.
 *
 * @param {NumberFieldProps} props - Field configuration and current value.
 * @returns {JSX.Element} The field.
 */
function NumberField({
  id,
  label,
  unit,
  hint,
  value,
  error,
  disabled,
  max,
  onChange,
}: NumberFieldProps) {
  const describedBy = `${id}-hint${error ? ` ${id}-error` : ''}`;
  const isVnd = unit === 'VND';
  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-neutral-700">
        {label}
      </label>
      <div
        className={`mt-1.5 flex items-center rounded-lg border bg-white focus-within:border-neutral-900 ${
          error ? 'border-rose-400' : 'border-neutral-300'
        } ${disabled ? 'bg-neutral-50' : ''}`}
      >
        <input
          id={id}
          name={id}
          type={isVnd ? 'text' : 'number'}
          inputMode="numeric"
          min={isVnd ? undefined : 0}
          max={isVnd ? undefined : max}
          step={isVnd ? undefined : 1}
          value={isVnd ? formatVndInput(value) : value}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) =>
            onChange(
              isVnd ? stripVndInput(event.target.value) : event.target.value,
            )
          }
          className="w-full min-w-0 rounded-lg bg-transparent px-3 py-2 text-sm text-neutral-900 focus:outline-none disabled:cursor-not-allowed disabled:text-neutral-500"
        />
        <span className="shrink-0 pr-3 text-xs text-neutral-500">{unit}</span>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-[11px] text-neutral-500">
        {hint}
      </p>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface GatewayStatusProps {
  credentialsConfigured: boolean;
  qrEnabled: boolean;
}

/**
 * Explains whether customers will actually see QR payment given the server
 * credentials and the toggle being edited.
 *
 * @param {GatewayStatusProps} props - Credential state and toggle value.
 * @returns {JSX.Element} A one-line status.
 */
function GatewayStatus({
  credentialsConfigured,
  qrEnabled,
}: GatewayStatusProps) {
  if (!credentialsConfigured) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
        <AlertTriangle className="h-3.5 w-3.5" />
        {msg('Gateway credentials missing on server.')}
      </p>
    );
  }
  return qrEnabled ? (
    <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" />
      {msg('Gateway ready. QR payment available to customers.')}
    </p>
  ) : (
    <p className="mt-2 flex items-center gap-1.5 text-xs text-neutral-500">
      <Lock className="h-3.5 w-3.5" />
      {msg('Gateway configured but disabled for customers.')}
    </p>
  );
}

/**
 * Loading placeholder matching the form layout.
 *
 * @returns {JSX.Element} Skeleton cards.
 */
function SettingsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3" aria-busy="true">
      <div className="space-y-6 xl:col-span-2">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-xl border border-neutral-200 bg-white"
          />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl border border-neutral-200 bg-white" />
    </div>
  );
}

/**
 * Parses the shipping inputs for the preview, falling back to the saved
 * values for an input that is currently invalid.
 *
 * @param {SystemSettingsFormValues} values - Form values being edited.
 * @param {SystemSettings} saved - Last saved settings.
 * @returns Shipping policy to preview.
 */
function previewPolicy(
  values: SystemSettingsFormValues,
  saved: SystemSettings,
) {
  const errors = validateSystemSettingsForm(values);
  return {
    defaultShippingFee: errors.defaultShippingFee
      ? saved.defaultShippingFee
      : Number(values.defaultShippingFee),
    freeShippingThreshold: errors.freeShippingThreshold
      ? saved.freeShippingThreshold
      : Number(values.freeShippingThreshold),
  };
}

/**
 * Maps server validation errors onto form fields.
 *
 * @param {ApiRequestError} error - Normalized request failure.
 * @returns {SystemSettingsFormErrors} Messages for recognised fields.
 */
function serverFieldErrors(error: ApiRequestError): SystemSettingsFormErrors {
  const known: Array<keyof UpdateSystemSettingsPayload> = [
    'defaultShippingFee',
    'freeShippingThreshold',
    'returnWindowDays',
    'orderReservationMinutes',
    'qrPaymentEnabled',
  ];
  const result: SystemSettingsFormErrors = {};
  for (const violation of error.fieldErrors) {
    const field = known.find((name) => name === violation.field);
    if (field) result[field] = violation.message;
  }
  return result;
}

/**
 * Formats an ISO timestamp for Vietnamese readers.
 *
 * @param {string} iso - ISO-8601 timestamp.
 * @returns {string} Localised date and time.
 */
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(uiLocale, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
