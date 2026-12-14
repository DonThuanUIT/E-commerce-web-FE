import { useMutation, useQuery } from '@tanstack/react-query';
import { Ruler } from 'lucide-react';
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
    <section className="rounded-md border border-[#eaeaea] bg-white p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <Ruler aria-hidden size={22} />
        <h1 className="text-2xl font-semibold tracking-tight">Số đo cơ thể</h1>
      </div>
      <p className="mt-2 text-sm text-zinc-600">
        Nhập đủ 5 số đo bằng số nguyên để lưu vào tài khoản.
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
          className="mt-7"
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
          <fieldset
            disabled={save.isPending}
            className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6"
          >
            {fields.map(([key, label, unit, min, max]) => (
              <label key={key} className="text-sm font-medium">
                {label}
                <span className="mt-2 flex items-center rounded-md border border-zinc-200 bg-zinc-50 pr-3 focus-within:border-black focus-within:ring-1 focus-within:ring-black">
                  <input
                    required
                    type="number"
                    inputMode="numeric"
                    name={key}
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
          <div className="mt-7 flex flex-col gap-4 border-t border-zinc-200 pt-5 sm:flex-row-reverse sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={save.isPending}
              className="cursor-pointer rounded-md bg-black px-8 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {save.isPending ? 'Đang lưu…' : 'Lưu số đo'}
            </button>
            {save.isSuccess && (
              <p role="status" className="text-sm text-emerald-800">
                Đã lưu số đo vào tài khoản.
              </p>
            )}
            {save.isError && (
              <p role="alert" className="text-sm text-rose-700">
                Chưa lưu được số đo. Vui lòng thử lại.
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
