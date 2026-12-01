import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart, useCartMutations } from '../hooks/useCart';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function ShoppingCart() {
  const cart = useCart();
  const { update, remove } = useCartMutations();
  const error = update.error ?? remove.error;
  const busy = update.isPending || remove.isPending;
  return (
    <div className="min-h-screen bg-[#faf9f6] text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-serif text-2xl tracking-[0.2em]">
            ATELIER
          </Link>
          <Link
            to="/auth/login?redirect=%2Fcart"
            className="text-xs tracking-widest uppercase"
          >
            Account
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-12 md:py-16">
        <h1 className="font-serif text-5xl">Shopping Bag</h1>
        {cart.isPending && (
          <p className="mt-6" role="status">
            Loading your bag…
          </p>
        )}
        {cart.isError && (
          <p className="mt-6" role="alert">
            {cart.error.message}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void cart.refetch()}
            >
              Try again
            </button>
          </p>
        )}
        {cart.data &&
          (cart.data.items.length === 0 ? (
            <div className="mt-8 grid justify-items-center gap-4 border border-neutral-200 bg-white p-12 text-center">
              <ShoppingBag aria-hidden="true" />
              <p>Your shopping bag is empty.</p>
              <Link to="/products" className="underline underline-offset-4">
                Continue shopping
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
              <section
                aria-label="Bag items"
                className="border-t border-neutral-200"
              >
                {error && (
                  <p role="alert" className="py-3 text-sm text-error">
                    {error.message}
                  </p>
                )}
                {cart.data.items.map(({ id, variant, quantity, lineTotal }) => (
                  <article
                    key={id}
                    className="flex flex-wrap items-start gap-5 border-b border-neutral-200 py-6"
                  >
                    {variant.imageUrl && (
                      <img
                        src={variant.imageUrl}
                        alt=""
                        className="h-28 w-20 bg-neutral-200 object-cover"
                      />
                    )}
                    <div className="min-w-36 flex-1 space-y-2">
                      <Link
                        to={`/products/${variant.productSlug}`}
                        className="font-serif text-xl hover:underline"
                      >
                        {variant.productName}
                      </Link>
                      <p className="text-sm text-neutral-600">
                        {variant.attributes
                          .map((attribute) => attribute.value)
                          .join(' / ')}
                      </p>
                      {!variant.purchasable && (
                        <p className="text-sm text-error">Unavailable</p>
                      )}
                      <div className="flex items-center gap-3 text-sm">
                        <button
                          type="button"
                          className="border border-neutral-300 p-1 disabled:opacity-40"
                          aria-label={`Decrease quantity of ${variant.productName}`}
                          disabled={
                            busy || !variant.purchasable || quantity <= 1
                          }
                          onClick={() =>
                            update.mutate({ id, quantity: quantity - 1 })
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          className="border border-neutral-300 p-1 disabled:opacity-40"
                          aria-label={`Increase quantity of ${variant.productName}`}
                          disabled={
                            busy ||
                            !variant.purchasable ||
                            quantity >= Math.min(99, variant.availableStock)
                          }
                          onClick={() =>
                            update.mutate({ id, quantity: quantity + 1 })
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        className="text-xs underline underline-offset-4 disabled:opacity-50"
                        onClick={() => remove.mutate(id)}
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-sm font-medium">
                      {money.format(lineTotal)}
                    </p>
                  </article>
                ))}
              </section>
              <aside className="h-fit border border-neutral-200 bg-white p-6">
                <h2 className="font-serif text-2xl">Order Summary</h2>
                <div className="mt-6 flex justify-between border-t border-neutral-200 pt-4 text-sm">
                  <span>Subtotal ({cart.data.itemCount})</span>
                  <strong>{money.format(cart.data.subtotal)}</strong>
                </div>
                <Link
                  to="/products"
                  className="mt-6 block w-full bg-neutral-900 px-4 py-3 text-center text-xs tracking-widest text-white uppercase"
                >
                  Continue shopping
                </Link>
              </aside>
            </div>
          ))}
      </main>
    </div>
  );
}
