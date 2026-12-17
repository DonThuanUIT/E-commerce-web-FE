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
    <div className="relative">
      <img
        ref={image}
        alt={file.name}
        className="size-20 rounded-md object-cover"
      />
      <button
        type="button"
        aria-label={'Xóa ảnh ' + file.name}
        className="absolute top-1 right-1 rounded-full bg-black/75 p-1 text-white"
        onClick={remove}
      >
        <X size={16} />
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
          : 'Chưa xác nhận được kết quả. Kiểm tra kết nối và thử lại.',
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
        className="inline-flex items-center gap-2 rounded-md border border-neutral-300 px-4 py-2 font-semibold hover:border-black"
        onClick={() => setOpen(true)}
      >
        <Star size={15} />
        Viết đánh giá
      </button>
    );
  return (
    <form
      aria-label={'Đánh giá ' + name}
      className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm sm:p-6"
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
        <legend className="mb-3 font-semibold">
          Bạn thấy sản phẩm thế nào?
        </legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={rating === n}
                aria-label={n + ' sao'}
                onClick={() => setRating(n)}
                className="p-1.5"
              >
                <Star
                  size={25}
                  className={
                    n <= rating
                      ? 'fill-amber-400 text-amber-500'
                      : 'text-neutral-400'
                  }
                />
              </button>
            ))}
          </div>
          <span className="text-xs text-neutral-600">
            {
              [
                '',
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
                className="rounded-full border border-neutral-300 px-3 py-2 text-xs aria-pressed:bg-black aria-pressed:text-white"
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
            className="mt-2 block w-full rounded-md border border-neutral-300 bg-white p-3 font-normal"
          />
          <span className="block text-right text-xs text-neutral-500">
            {comment.length}/1500
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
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
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-neutral-400 bg-white px-3 py-3 text-xs focus-within:outline">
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
                  if (
                    next.length > 3 ||
                    next.some(
                      (x) =>
                        !['image/jpeg', 'image/png'].includes(x.type) ||
                        !x.size ||
                        x.size > 1048576,
                    )
                  ) {
                    setError(
                      'Chỉ chọn tối đa 3 ảnh JPG hoặc PNG, mỗi ảnh tối đa 1 MB.',
                    );
                    return;
                  }
                  setFiles(next);
                  setError('');
                }}
              />
            </label>
          )}
        </div>
        <p className="text-xs text-neutral-600">
          Ảnh tùy chọn · JPG hoặc PNG · Tối đa 1 MB, 12 MP và 6000 px mỗi chiều.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3 py-2"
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
