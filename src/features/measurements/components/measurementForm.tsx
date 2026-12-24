import { msg } from '../../../shared/i18n/language.ts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MeasurementGuide } from './measurementGuide';
import { ChevronDown } from 'lucide-react';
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
    <section className="@container">
      <div className="shop-title">
        <h1 className="shop-h1">{msg('Body measurements')}</h1>
        <p className="max-w-160 pt-2 text-ink-soft">
          {msg(
            'Enter all 5 measurements, rounded to the nearest whole number. For 60.5 kg, enter 61.',
          )}
        </p>
      </div>
      {measurements.isPending ? (
        <div className="grid max-w-80 gap-5 pt-8">
          <p role="status" className="shop-sub">
            {msg('Loading measurements…')}
          </p>
          {measurementFields.map(([key]) => (
            <div key={key} className="shop-skeleton h-13" />
          ))}
        </div>
      ) : measurements.isError ? (
        <div className="grid justify-items-start gap-4 pt-8">
          <p role="alert">{msg('Could not load measurements.')}</p>
          <button
            type="button"
            className="shop-btn"
            onClick={() => void measurements.refetch()}
          >
            {msg('Retry')}
          </button>
        </div>
      ) : (
        <form
          className="grid min-w-0 items-start gap-6 pt-8 @min-[820px]:grid-cols-[320px_minmax(0,1fr)] @min-[820px]:gap-12"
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
          <div className="min-w-0 bg-ground @min-[820px]:order-last @min-[820px]:p-6">
            <button
              type="button"
              className="flex h-13 w-full cursor-pointer items-center justify-between px-4 font-medium @min-[820px]:hidden"
              aria-expanded={expanded}
              aria-controls="measure-guide"
              onClick={() => setExpanded(!expanded)}
            >
              {msg('Measuring guide')}
              <ChevronDown
                className={`size-4 ${expanded ? 'rotate-180' : ''}`}
                strokeWidth={1.6}
                aria-hidden
              />
            </button>
            <p className="pb-3 text-lg leading-[26px] @max-[820px]:hidden">
              {msg('Measuring guide')}
            </p>
            <div
              className={`flex flex-wrap gap-2 px-4 @min-[820px]:px-0 ${expanded ? '' : '@max-[820px]:hidden'}`}
              role="group"
              aria-label={msg('Choose a measurement for instructions')}
            >
              {measurementFields.map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={active === key}
                  onClick={() => setActive(key)}
                  className="h-11 min-w-14 cursor-pointer border border-field bg-white px-4 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {label}
                </button>
              ))}
            </div>
            <MeasurementGuide active={active} expanded={expanded} />
          </div>
          <div className="grid min-w-0 gap-5">
            <fieldset disabled={save.isPending} className="grid min-w-0 gap-5">
              {measurementFields.map(([key, label, unit, min, max]) => (
                <label key={key} className="block min-w-0">
                  <span className="shop-label">
                    {label}
                    <em>
                      {min}–{max} {unit}
                    </em>
                  </span>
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
                      className="shop-input pr-12"
                    />
                    <span className="pointer-events-none absolute top-[15px] right-3.5 text-ink-soft">
                      {unit}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            {save.isSuccess && (
              <p role="status" className="shop-note shop-note-ok">
                {msg('Measurements saved to your account.')}
              </p>
            )}
            {save.isError && (
              <p role="alert" className="shop-note shop-note-alert">
                {msg('Could not save measurements. Try again.')}
              </p>
            )}
            <button
              type="submit"
              disabled={save.isPending}
              className="shop-btn w-full"
            >
              {save.isPending ? msg('Saving…') : msg('Save measurements')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
