import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useId, useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, X } from 'lucide-react';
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
    <div className="relative size-22 bg-white">
      <img ref={image} alt={file.name} className="size-full object-cover" />
      <button
        type="button"
        aria-label={msg('Remove image ') + file.name}
        className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center bg-white/90"
        onClick={remove}
      >
        <X className="size-5" strokeWidth={1.6} aria-hidden />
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
  const fieldId = useId();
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
      if (
        e instanceof ApiRequestError &&
        e.status === 400 &&
        files.length > 0
      ) {
        setError(
          msg(
            'Check your review and photos. Use JPG or PNG files up to 1 MB each. If needed, reduce the image dimensions and try again.',
          ),
        );
        return;
      }
      if (e instanceof ApiRequestError && e.status === 409)
        void reviewed.refetch();
      setError(
        e instanceof ApiRequestError && e.status
          ? e.message
          : msg(
              'We could not confirm submission. Check your order before trying again.',
            ),
      );
    },
  });
  if (send.isSuccess)
    return (
      <p role="status" className="text-sm leading-5 text-ok">
        {msg('Review submitted.')}{' '}
        <Link className="shop-link" to={'/products/' + send.data + '#reviews'}>
          {msg('View on product page')}
        </Link>
      </p>
    );
  if (reviewed.isPending)
    return (
      <p role="status" className="shop-sub">
        {msg('Checking reviews…')}
      </p>
    );
  if (reviewed.isError)
    return (
      <button
        type="button"
        className="shop-link text-alert"
        onClick={() => void reviewed.refetch()}
      >
        {msg('Could not load reviews. Retry.')}
      </button>
    );
  if (reviewed.data.includes(itemId))
    return <span className="shop-tag shop-tag-ok">{msg('Reviewed')}</span>;
  if (!open)
    return (
      <button
        type="button"
        className="shop-btn shop-btn-outline shop-btn-sm"
        onClick={() => setOpen(true)}
      >
        {msg('Write a review')}
      </button>
    );
  return (
    <form
      aria-label={msg('Review ') + name}
      className="mt-2 min-w-0 bg-ground p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating || !fit || !comment.trim()) {
          setError(msg('Choose a rating and fit, then add a comment.'));
          return;
        }
        setError('');
        send.mutate();
      }}
    >
      <fieldset disabled={send.isPending} className="min-w-0 space-y-5">
        <fieldset>
          <legend className="pb-1.5 font-semibold">
            {msg('How was this product?')}
          </legend>
          <div className="flex flex-wrap items-center">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={rating === n}
                aria-label={n + msg(' stars')}
                onClick={() => setRating(n)}
                className="grid size-11 cursor-pointer place-items-center"
              >
                <Star
                  className={`size-6.5 ${n <= rating ? 'fill-ink' : ''}`}
                  strokeWidth={1.6}
                  aria-hidden
                />
              </button>
            ))}
            <span aria-live="polite" className="pl-2.5 text-sm leading-5">
              {
                [
                  msg('Choose 1 to 5 stars'),
                  msg('Very dissatisfied'),
                  msg('Dissatisfied'),
                  msg('Neutral'),
                  msg('Satisfied'),
                  msg('Very satisfied'),
                ][rating]
              }
            </span>
          </div>
        </fieldset>
        <fieldset>
          <legend className="pb-1.5 font-semibold">{msg('Fit')}</legend>
          <div className="flex flex-wrap gap-2">
            {fitLabels.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={fit === i + 1}
                onClick={() => setFit(i + 1)}
                className="min-h-11 cursor-pointer rounded-full border border-field bg-white px-4 py-1.5 text-sm leading-5 hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={fieldId + '-comment'} className="shop-label">
            {msg('Comment')}
          </label>
          <textarea
            id={fieldId + '-comment'}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder={msg('Share your thoughts on the fabric and fit...')}
            aria-describedby={error ? fieldId + '-error' : undefined}
            className="shop-input"
          />
          <p className="shop-hint text-right">{comment.length}/1500</p>
        </div>
        <div>
          <div className="flex flex-wrap gap-3">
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
              <label className="relative flex size-22 cursor-pointer items-center justify-center border border-dashed border-field bg-white p-1.5 text-center text-[13px] leading-[18px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
                <span>
                  {msg('Add photos (')}
                  {files.length}/3)
                </span>
                <input
                  type="file"
                  className="sr-only"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={(e) => {
                    const next = [
                      ...files,
                      ...Array.from(e.target.files ?? []),
                    ];
                    e.target.value = '';
                    if (next.length > 3) {
                      setError(
                        msg('Select up to 3 photos. Choose fewer photos.'),
                      );
                      return;
                    }
                    for (const [index, file] of next.entries()) {
                      const label = msg('Photo ') + (index + 1);
                      if (!['image/jpeg', 'image/png'].includes(file.type)) {
                        setError(label + msg(' must be JPG or PNG.'));
                        return;
                      }
                      if (!file.size) {
                        setError(
                          label + msg(' is empty. Choose another photo.'),
                        );
                        return;
                      }
                      if (file.size > 1048576) {
                        setError(
                          label + msg(' exceeds 1 MB. Choose a smaller photo.'),
                        );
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
          <p className="shop-hint">
            {msg('Add up to 3 JPG or PNG photos, up to 1 MB each.')}
          </p>
          <details className="shop-sub">
            <summary className="cursor-pointer py-3 text-link">
              {msg('Photo resolution limits')}
            </summary>
            {msg('Up to 12 megapixels per photo and 6000 px per side.')}
          </details>
        </div>
        {error && (
          <p
            id={fieldId + '-error'}
            role="alert"
            className="text-sm leading-5 text-alert"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="shop-btn shop-btn-outline shop-btn-sm"
          >
            {msg('Collapse')}
          </button>
          <button
            type="submit"
            className="shop-btn shop-btn-sm disabled:bg-white"
          >
            {send.isPending ? msg('Sending…') : msg('Submit review')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
