import { useEffect, useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { axiosInstance } from '../../../config/axios';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { fitLabels } from '../../product/types/product';
import { productKeys } from '../../product/hooks/productKeys';

function Preview({ file, remove }: { file: File; remove: () => void }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const src = URL.createObjectURL(file);
    if (image.current) image.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div className="relative aspect-square w-[min(5rem,calc((100%_-_1rem)/3))]">
      <img
        ref={image}
        alt={file.name}
        className="size-full rounded-md object-cover"
      />
      <button
        type="button"
        aria-label={'Xóa ảnh ' + file.name}
        className="absolute top-0 right-0 grid size-11 place-items-center rounded-full text-white focus-visible:ring-2"
        onClick={remove}
      >
        <X size={25} className="rounded-full bg-black/80 p-1" />
      </button>
    </div>
  );
}

export function PurchaseReview({
  orderId,
  itemId,
  name,
}: {
  orderId: string;
  itemId: string;
  name: string;
}) {
  const client = useQueryClient();
  const key = ['reviewed-items', orderId];
  const reviewed = useQuery({
    queryKey: key,
    queryFn: async () =>
      (
        await axiosInstance.get<{ data: string[] }>(
          '/v1/orders/' + orderId + '/reviewed-items',
        )
      ).data.data,
  });
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [fit, setFit] = useState(0);
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const send = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const form = new FormData();
      form.set('rating', String(rating));
      form.set('fit', String(fit));
      form.set('comment', comment.trim());
      files.forEach((file) => form.append('images', file));
      return (
        await axiosInstance.post<{ data: string }>(
          '/v1/orders/items/' + itemId + '/review',
          form,
        )
      ).data.data;
    },
    onSuccess: (slug) => {
      client.setQueryData<string[]>(key, (old) => [...(old ?? []), itemId]);
      void client.invalidateQueries({ queryKey: productKeys.detail(slug) });
      void client.invalidateQueries({ queryKey: ['products', 'catalog'] });
      setFiles([]);
    },
    onError: (e) => {
      if (e instanceof ApiRequestError && e.status === 409)
        void reviewed.refetch();
      setError(
        e instanceof ApiRequestError && e.status
          ? e.message
          : 'Chưa rõ đánh giá đã được gửi chưa. Kiểm tra lại đơn hàng trước khi gửi lại.',
      );
    },
  });
  if (send.isSuccess)
    return (
      <p role="status" className="text-emerald-800">
        Đã gửi đánh giá.{' '}
        <Link className="underline" to={'/products/' + send.data + '#reviews'}>
          Xem trên trang sản phẩm
        </Link>
      </p>
    );
  if (reviewed.isPending) return <p role="status">Đang kiểm tra đánh giá…</p>;
  if (reviewed.isError)
    return (
      <button
        type="button"
        className="underline"
        onClick={() => void reviewed.refetch()}
      >
        Không tải được đánh giá. Thử lại
      </button>
    );
  if (reviewed.data.includes(itemId))
    return <span className="font-medium text-emerald-800">Đã đánh giá</span>;
  if (!open)
    return (
      <button
        type="button"
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-neutral-300 px-4 py-2 font-semibold hover:border-black"
        onClick={() => setOpen(true)}
      >
        <Star size={15} />
        Viết đánh giá
      </button>
    );
  return (
    <form
      aria-label={'Đánh giá ' + name}
      className="min-w-0 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating || !fit || !comment.trim()) {
          setError('Hãy chọn số sao, độ vừa vặn và nhập nhận xét.');
          return;
        }
        setError('');
        send.mutate();
      }}
    >
      <fieldset disabled={send.isPending} className="min-w-0 space-y-4">
        <legend className="mb-2 text-base font-semibold">
          Bạn thấy sản phẩm thế nào?
        </legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <div className="flex max-w-full">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={rating === n}
                aria-label={n + ' sao'}
                onClick={() => setRating(n)}
                className="grid size-11 min-w-0 place-items-center rounded-lg transition-colors hover:bg-amber-100 focus-visible:ring-2"
              >
                <Star
                  size={28}
                  className={
                    'motion-safe:transition-colors ' +
                    (n <= rating
                      ? 'fill-amber-400 text-amber-500'
                      : 'text-neutral-400')
                  }
                />
              </button>
            ))}
          </div>
          <span
            aria-live="polite"
            className="text-sm font-medium text-stone-700"
          >
            {
              [
                'Chọn từ 1 đến 5 sao',
                'Rất không hài lòng',
                'Không hài lòng',
                'Bình thường',
                'Hài lòng',
                'Rất hài lòng',
              ][rating]
            }
          </span>
        </div>
        <fieldset>
          <legend className="mb-2 font-medium">Độ vừa vặn</legend>
          <div className="flex flex-wrap gap-2">
            {fitLabels.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={fit === i + 1}
                onClick={() => setFit(i + 1)}
                className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 py-2 text-xs font-medium transition-colors aria-pressed:bg-black aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block font-medium">
          Nhận xét
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="Chia sẻ về chất liệu, phom dáng hoặc cảm giác khi mặc…"
            className="mt-2 block w-full rounded-md border border-neutral-300 bg-white p-3 text-base font-normal"
          />
          <span className="block text-right text-xs text-neutral-500">
            {comment.length}/1500
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {files.map((file, i) => (
            <Preview
              key={i + '-' + file.name}
              file={file}
              remove={() => {
                setFiles(files.filter((x) => x !== file));
                setError('');
              }}
            />
          ))}
          {files.length < 3 && (
            <label className="flex min-h-14 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-neutral-400 bg-white px-3 py-3 text-xs focus-within:outline">
              <Camera size={18} />
              Thêm ảnh ({files.length}/3)
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png"
                multiple
                onChange={(e) => {
                  const next = [...files, ...Array.from(e.target.files ?? [])];
                  e.target.value = '';
                  if (next.length > 3) {
                    setError(
                      'Bạn chỉ có thể thêm tối đa 3 ảnh. Hãy chọn ít ảnh hơn.',
                    );
                    return;
                  }
                  for (const [index, file] of next.entries()) {
                    const label = 'Ảnh thứ ' + (index + 1);
                    if (!['image/jpeg', 'image/png'].includes(file.type)) {
                      setError(
                        label +
                          ' không đúng định dạng. Hãy chọn ảnh JPG hoặc PNG.',
                      );
                      return;
                    }
                    if (!file.size) {
                      setError(label + ' là tệp trống. Hãy chọn ảnh khác.');
                      return;
                    }
                    if (file.size > 1048576) {
                      setError(label + ' lớn hơn 1 MB. Hãy chọn ảnh nhỏ hơn.');
                      return;
                    }
                  }
                  setFiles(next);
                  setError('');
                }}
              />
            </label>
          )}
        </div>
        <p className="text-xs text-neutral-600">
          Bạn có thể thêm tối đa 3 ảnh JPG hoặc PNG, mỗi ảnh không quá 1 MB.
        </p>
        <details className="text-xs text-neutral-600">
          <summary className="cursor-pointer py-2">
            Giới hạn độ phân giải ảnh
          </summary>
          Mỗi ảnh tối đa 12 megapixel (12 MP). Chiều rộng và chiều cao không quá
          6000 px.
        </details>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 px-3 py-2"
          >
            Thu gọn
          </button>
          <button
            type="submit"
            className="rounded-md bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {send.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
