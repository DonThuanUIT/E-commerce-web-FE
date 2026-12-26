import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductImage } from '../../../shared/components/ProductImage';
import { msg } from '../../../shared/i18n/language.ts';

const VISIBLE_MS = 5000;

export interface AddedItem {
  name: string;
  /** Color and size. */
  selection: string;
  quantity: number;
  imageUrl: string | null;
}

/**
 * Small panel below the cart button that confirms the last added item. Keep it mounted and
 * pass `null` to hide it. It leaves by itself, but not while it is pointed at or focused.
 */
export function AddedToCart({
  item,
  onClose,
}: {
  item: AddedItem | null;
  onClose: () => void;
}) {
  // The panel still shows the item while it slides out.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!item || held) return;
    const timer = window.setTimeout(onClose, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [item, held, onClose]);

  return (
    <>
      <p role="status" className="sr-only">
        {item &&
          msg(
            'Added {0} × "{1}"{2} to cart.',
            item.quantity,
            item.name,
            item.selection ? ` (${item.selection})` : '',
          )}
      </p>
      <section
        aria-label={msg('Added to cart')}
        data-open={item !== null}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        className="shop-pop fixed top-16 right-4 z-30 w-[min(360px,calc(100vw-32px))] bg-white p-4 text-ink shadow-[0_8px_28px_rgb(0_0_0/0.18)] desk:top-20 desk:right-[max(24px,calc((100vw-1240px)/2+24px))]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{msg('Added to cart')}</h2>
          <button
            type="button"
            aria-label={msg('Close')}
            onClick={onClose}
            className="shop-icon-btn -my-2.5 -mr-2.5"
          >
            <X className="size-5" strokeWidth={1.6} aria-hidden />
          </button>
        </div>
        {shown && (
          <div className="flex gap-3.5 py-3.5">
            <ProductImage
              src={shown.imageUrl}
              alt=""
              className="h-24 w-18 flex-none bg-ground object-cover"
            />
            <div className="min-w-0 wrap-anywhere">
              <p className="line-clamp-2">{shown.name}</p>
              {shown.selection && (
                <p className="shop-sub pt-1">{shown.selection}</p>
              )}
              <p className="shop-sub">
                {msg('Quantity')}: {shown.quantity}
              </p>
            </div>
          </div>
        )}
        <Link to="/cart" className="shop-btn shop-btn-sm w-full">
          {msg('View your cart')}
        </Link>
      </section>
    </>
  );
}
