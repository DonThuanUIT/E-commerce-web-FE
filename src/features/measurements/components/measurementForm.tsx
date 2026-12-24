import { msg } from '../../../shared/i18n/language.ts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MeasurementGuide } from './measurementGuide';
import { Ruler, ChevronDown, CheckCircle2 } from 'lucide-react';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import {
  getMeasurements,
  saveMeasurements,
} from '../services/measurementService';
import {
  measurementFields,
  type MeasurementKey,
} from '../utils/measurementFields';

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
    <section className="rounded-xs border border-line bg-white p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <Ruler aria-hidden size={22} />
        <h1 className="text-2xl font-semibold">{msg('Body measurements')}</h1>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {msg(
          'Enter all 5 measurements, rounded to the nearest whole number. For 60.5 kg, enter 61.',
        )}
      </p>
      {measurements.isPending ? (
        <p role="status" className="mt-6 text-sm">
          {msg('Loading measurements…')}
        </p>
      ) : measurements.isError ? (
        <p role="alert" className="mt-6 text-sm">
          {msg('Could not load measurements.')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void measurements.refetch()}
          >
            {msg('Retry')}
          </button>
        </p>
      ) : (
        <form
          className="mt-6 grid min-w-0 items-start gap-5 md:grid-cols-[2fr_3fr] lg:gap-8"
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
              className="flex min-h-11 w-full items-center justify-between rounded-xs bg-mist-light px-4 text-sm font-semibold md:hidden"
              aria-expanded={expanded}
              aria-controls="measure-guide"
              onClick={() => setExpanded(!expanded)}
            >
              {msg('Measuring guide')}{' '}
              <ChevronDown size={18} className={expanded ? 'rotate-180' : ''} />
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
                    className="min-h-11 rounded-xs px-2 text-sm font-medium text-ink aria-pressed:bg-wine aria-pressed:text-white"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="min-w-0 self-center">
            <fieldset
              disabled={save.isPending}
              className="grid min-w-0 grid-cols-2 gap-4"
            >
              {measurementFields.map(([key, label, unit, min, max]) => (
                <label
                  key={key}
                  className="min-w-0 text-sm font-medium last:col-span-2"
                >
                  {label}
                  <span className="mt-2 flex items-center rounded-xs border border-line bg-mist-light pr-3 focus-within:border-wine focus-within:ring-1 focus-within:ring-wine">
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
                      className="h-12 w-full min-w-0 bg-transparent px-3 text-base font-normal outline-none placeholder:text-ink-soft"
                    />
                    <span className="text-sm text-ink-soft">{unit}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="mt-5 space-y-3">
              <button
                type="submit"
                disabled={save.isPending}
                className="min-h-12 w-full cursor-pointer rounded-xs bg-wine px-8 py-3 text-sm font-semibold text-white hover:bg-wine-deep disabled:opacity-60"
              >
                {save.isPending ? msg('Saving…') : msg('Save measurements')}
              </button>
              {save.isSuccess && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-sm text-ok"
                >
                  <CheckCircle2 size={16} />{' '}
                  {msg('Measurements saved to your account.')}
                </p>
              )}
              {save.isError && (
                <p role="alert" className="text-sm text-danger">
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
