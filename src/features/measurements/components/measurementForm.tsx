import { msg } from '../../../shared/i18n/language.ts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MeasurementGuide } from './measurementGuide';
import { ChevronDown } from 'lucide-react';
import { StatusMark } from '../../../shared/components/statusMark';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import {
  getMeasurements,
  saveMeasurements,
} from '../services/measurementService';
import {
  measurementFields,
  type MeasurementKey,
} from '../utils/measurementFields';

/**
 * Form for the signed-in customer's body measurements, with a drawing that
 * shows how to take the one being typed.
 *
 * @returns {React.JSX.Element} Measurements section of the account pages.
 */
export function MeasurementForm() {
  const [active, setActive] = useState<MeasurementKey>('chest');
  const [expanded, setExpanded] = useState(false);
  const customerId = customerTokenStorage.getCustomerProfile()?.id;
  const measurements = useQuery({
    queryKey: ['measurements', customerId],
    queryFn: ({ signal }) => getMeasurements(signal),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const save = useMutation({
    mutationFn: saveMeasurements,
    networkMode: 'always',
  });

  return (
    <section>
      <h1 className="type-h1">{msg('Body measurements')}</h1>
      <p className="mt-3 max-w-[620px] text-ink-soft">
        {msg(
          'Enter all 5 measurements, rounded to the nearest whole number. For 60.5 kg, enter 61.',
        )}
      </p>
      {measurements.isPending ? (
        <p role="status" className="mt-8 text-ink-soft">
          {msg('Loading measurements…')}
        </p>
      ) : measurements.isError ? (
        <div className="mt-8 flex flex-col items-start gap-5">
          <p role="alert" className="notice w-full text-danger">
            {msg('Could not load measurements.')}
          </p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => void measurements.refetch()}
          >
            {msg('Retry')}
          </button>
        </div>
      ) : (
        <form
          className="mt-8 grid min-w-0 items-start gap-6 md:grid-cols-2 lg:mt-10 lg:gap-14"
          onChange={() => save.reset()}
          onSubmit={(event) => {
            event.preventDefault();
            if (save.isPending) return;
            if (customerTokenStorage.getCustomerProfile()?.id !== customerId) {
              window.location.reload();
              return;
            }
            const data = new FormData(event.currentTarget);
            save.mutate({
              heightCm: Number(data.get('heightCm')),
              weightKg: Number(data.get('weightKg')),
              chest: Number(data.get('chest')),
              waist: Number(data.get('waist')),
              hip: Number(data.get('hip')),
            });
          }}
        >
          <div>
            <button
              type="button"
              className="flex min-h-13 w-full cursor-pointer items-center justify-between bg-mist-light px-4 text-[15px] font-semibold md:hidden"
              aria-expanded={expanded}
              aria-controls="measure-guide"
              onClick={() => setExpanded(!expanded)}
            >
              {msg('Measuring guide')}{' '}
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.6}
                className={`size-5 ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
            <MeasurementGuide active={active} expanded={expanded} />
            {expanded && (
              <div
                className="mt-2 flex flex-wrap justify-center gap-1 md:hidden"
                role="group"
                aria-label={msg('Choose a measurement for instructions')}
              >
                {measurementFields.map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={active === key}
                    onClick={() => setActive(key)}
                    className="min-h-11 cursor-pointer px-2.5 text-[15px] font-medium aria-pressed:bg-wine aria-pressed:text-white"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <fieldset
              disabled={save.isPending}
              className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-5"
            >
              {measurementFields.map(([key, label, unit, min, max]) => (
                <label key={key} className="min-w-0 last:col-span-2">
                  <span className="field-label">{label}</span>
                  <span className="relative block">
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      name={key}
                      onFocus={() => {
                        setActive(key);
                        setExpanded(false);
                      }}
                      aria-describedby={
                        active === key ? 'measure-tip' : undefined
                      }
                      min={min}
                      max={max}
                      step={1}
                      defaultValue={measurements.data?.[key] ?? ''}
                      placeholder={`${min}–${max}`}
                      className="field pr-12"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-soft">
                      {unit}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="mt-7 space-y-3">
              <button
                type="submit"
                disabled={save.isPending}
                className="btn btn-primary w-full"
              >
                {save.isPending ? msg('Saving…') : msg('Save measurements')}
              </button>
              {save.isSuccess && (
                <p role="status">
                  <StatusMark tone="ok">
                    {msg('Measurements saved to your account.')}
                  </StatusMark>
                </p>
              )}
              {save.isError && (
                <p role="alert" className="notice text-danger">
                  {msg('Could not save measurements. Try again.')}
                </p>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
