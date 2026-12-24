import { msg } from '../../../shared/i18n/language.ts';
import { useEffect, useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { axiosInstance } from '../../../config/axios';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { fitLabels } from '../../product/types/product';
import { productKeys } from '../../product/hooks/productKeys';
import { StatusMark } from '../../../shared/components/statusMark';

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
        className="size-full rounded-xs object-cover"
      />
      <button
        type="button"
        aria-label={msg('Remove image ') + file.name}
        className="absolute top-0 right-0 grid size-11 place-items-center rounded-xs text-white focus-visible:ring-2"
        onClick={remove}
      >
        <X size={25} className="rounded-xs bg-ink/80 p-1" />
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
          : msg(
              'We could not confirm submission. Check your order before trying again.',
            ),
      );
    },
  });
  if (send.isSuccess)
    return (
      <p role="status" className="font-medium text-ok">
        {msg('Review submitted.')}{' '}
        <Link
          className="underline underline-offset-4"
          to={'/products/' + send.data + '#reviews'}
        >
          {msg('View on product page')}
        </Link>
      </p>
    );
  if (reviewed.isPending)
    return (
      <p role="status" className="text-ink-soft">
        {msg('Checking reviews…')}
      </p>
    );
  if (reviewed.isError)
    return (
      <button
        type="button"
        className="btn btn-text"
        onClick={() => void reviewed.refetch()}
      >
        {msg('Could not load reviews. Retry.')}
      </button>
    );
  if (reviewed.data.includes(itemId))
    return <StatusMark tone="ok">{msg('Reviewed')}</StatusMark>;
  if (!open)
    return (
      <button
        type="button"
        className="btn btn-outline"
        onClick={() => setOpen(true)}
      >
        <Star size={16} aria-hidden />
        {msg('Write a review')}
      </button>
    );
  return (
    <form
      aria-label={msg('Review ') + name}
      className="min-w-0 bg-mist-light p-4 text-sm sm:p-6"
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
        <legend className="mb-2 type-h3">{msg('How was this product?')}</legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <div className="flex max-w-full">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={rating === n}
                aria-label={n + msg(' stars')}
                onClick={() => setRating(n)}
                className="group grid size-11 min-w-0 cursor-pointer place-items-center rounded-xs"
              >
                <Star
                  size={28}
                  className={
                    'motion-safe:transition-colors ' +
                    (n <= rating
                      ? 'fill-wine text-wine'
                      : 'fill-white text-ink-mid group-hover:text-wine')
                  }
                />
              </button>
            ))}
          </div>
          <span aria-live="polite" className="text-sm font-medium text-ink">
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
        <fieldset>
          <legend className="mb-2 font-semibold">{msg('Fit')}</legend>
          <div className="flex flex-wrap gap-2">
            {fitLabels.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={fit === i + 1}
                onClick={() => setFit(i + 1)}
                className="min-h-11 cursor-pointer rounded-xs border border-field bg-white px-3.5 text-sm hover:border-ink aria-pressed:border-wine aria-pressed:bg-wine aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block font-semibold">
          {msg('Comment')}
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder={msg('Share your thoughts on the fabric and fit...')}
            className="field mt-1.5 font-normal"
          />
          <span className="block pt-1 text-right text-sm font-normal text-ink-soft">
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
            <label className="flex min-h-14 cursor-pointer items-center gap-2 rounded-xs border border-dashed border-field bg-white px-4 py-3 text-sm hover:border-ink focus-within:outline-2 focus-within:outline-wine">
              <Camera size={18} aria-hidden />
              {msg('Add photos (')}
              {files.length}/3)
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
                      setError(label + msg(' is empty. Choose another photo.'));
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
        <p className="text-sm text-ink-soft">
          {msg('Add up to 3 JPG or PNG photos, up to 1 MB each.')}
        </p>
        <details className="text-sm text-ink-soft">
          <summary className="cursor-pointer py-3">
            {msg('Photo resolution limits')}
          </summary>
          {msg('Up to 12 megapixels per photo and 6000 px per side.')}
        </details>
        {error && (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-x-6 gap-y-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="btn btn-text min-h-13"
          >
            {msg('Collapse')}
          </button>
          <button type="submit" className="btn btn-primary">
            {send.isPending ? msg('Sending…') : msg('Submit review')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
