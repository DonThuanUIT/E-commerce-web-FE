import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { axiosInstance } from '../../../config/axios';

export function ReviewPhotos({ ids }: { ids: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState('');
  if (!ids.length) return null;
  return (
    <div className="flex gap-2 pt-2">
      {ids.map((id, i) => {
        const src = axiosInstance.getUri({
          url: '/v1/products/review-images/' + id,
        });
        return (
          <button
            key={id}
            type="button"
            aria-label={'Phóng to ảnh ' + (i + 1)}
            onClick={() => {
              setSelected(src);
              dialog.current?.showModal();
            }}
            className="cursor-zoom-in overflow-hidden rounded-md"
          >
            <img
              loading="lazy"
              className="size-20 object-cover"
              src={src}
              alt={'Ảnh từ người mua ' + (i + 1)}
            />
          </button>
        );
      })}
      <dialog
        aria-label="Ảnh đánh giá"
        ref={dialog}
        className="m-auto max-w-[92vw] rounded-lg bg-black backdrop:bg-black/70"
      >
        {selected && (
          <img
            src={selected}
            alt="Ảnh thực tế từ người mua"
            className="max-h-[82dvh] object-contain"
          />
        )}
        <button
          type="button"
          aria-label="Đóng ảnh"
          onClick={() => dialog.current?.close()}
          className="absolute top-2 right-2 rounded-full bg-black/70 p-2 text-white"
        >
          <X size={20} />
        </button>
      </dialog>
    </div>
  );
}
