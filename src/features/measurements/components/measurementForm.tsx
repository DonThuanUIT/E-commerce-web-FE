import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MeasurementGuide } from './measurementGuide';
import { Ruler, ChevronDown, CheckCircle2 } from 'lucide-react';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import {
  getMeasurements,
  saveMeasurements,
} from '../services/measurementService';

const fields = [
  ['heightCm', 'Chiều cao', 'cm', 100, 250],
  ['weightKg', 'Cân nặng', 'kg', 30, 200],
  ['chest', 'Vòng ngực', 'cm', 50, 150],
  ['waist', 'Vòng eo', 'cm', 40, 150],
  ['hip', 'Vòng hông', 'cm', 50, 150],
] as const;

export function MeasurementForm() {
  const [active, setActive] = useState<(typeof fields)[number][0]>('chest');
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
    <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <Ruler aria-hidden size={22} />
        <h1 className="text-2xl font-semibold tracking-tight">Số đo cơ thể</h1>
      </div>
      <p className="mt-2 text-sm text-zinc-600">
        Nhập đủ 5 số đo, làm tròn đến số nguyên gần nhất.
      </p>
      {measurements.isPending ? (
        <p role="status" className="mt-6 text-sm">
          Đang tải số đo…
        </p>
      ) : measurements.isError ? (
        <p role="alert" className="mt-6 text-sm">
          Không tải được số đo.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void measurements.refetch()}
          >
            Thử lại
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
              className="flex min-h-11 w-full items-center justify-between rounded-lg bg-stone-100 px-4 text-sm font-semibold md:hidden"
              aria-expanded={expanded}
              aria-controls="measure-guide"
              onClick={() => setExpanded(!expanded)}
            >
              Hướng dẫn cách đo{' '}
              <ChevronDown size={18} className={expanded ? 'rotate-180' : ''} />
            </button>
            <MeasurementGuide active={active} expanded={expanded} />
            {expanded && (
              <div
                className="mt-2 flex flex-wrap justify-center gap-1 md:hidden"
                role="group"
                aria-label="Chọn số đo để xem hướng dẫn"
              >
                {fields.map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={active === key}
                    onClick={() => setActive(key)}
                    className="min-h-11 rounded-md px-2 text-xs font-medium text-stone-700 aria-pressed:bg-stone-900 aria-pressed:text-white"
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
              {fields.map(([key, label, unit, min, max]) => (
                <label
                  key={key}
                  className="min-w-0 text-sm font-medium last:col-span-2"
                >
                  {label}
                  <span className="mt-2 flex items-center rounded-md border border-zinc-200 bg-zinc-50 pr-3 focus-within:border-black focus-within:ring-1 focus-within:ring-black">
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
                      className="h-12 w-full min-w-0 bg-transparent px-3 text-base font-normal outline-none placeholder:text-zinc-500"
                    />
                    <span className="text-xs text-zinc-600">{unit}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="mt-5 space-y-3">
              <button
                type="submit"
                disabled={save.isPending}
                className="min-h-12 w-full cursor-pointer rounded-lg bg-black px-8 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                {save.isPending ? 'Đang lưu…' : 'Lưu số đo'}
              </button>
              {save.isSuccess && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-sm text-emerald-800"
                >
                  <CheckCircle2 size={16} /> Đã lưu số đo vào tài khoản.
                </p>
              )}
              {save.isError && (
                <p role="alert" className="text-sm text-rose-700">
                  Chưa lưu được số đo. Vui lòng thử lại.
                </p>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
