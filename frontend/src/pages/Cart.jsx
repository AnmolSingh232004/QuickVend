import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchCart, updateCartItem, removeCartItem } from '../store/slices/cartSlice';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import Spinner from '../components/Spinner';
import { formatPrice } from '../utils';
import { useToast } from '../utils/toast';

function CartItemImage({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-400 dark:text-slate-500">
        <Icon name="image" size={26} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

export default function Cart() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { items, loading, loaded, error } = useSelector((s) => s.cart);
  const [busy, setBusy] = useState(false);

  const count = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const total = items.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0);

  const changeQuantity = async (item, quantity) => {
    if (busy || quantity < 1 || quantity === item.quantity) return;
    setBusy(true);
    const res = await dispatch(updateCartItem({ itemId: item.id, quantity }));
    if (res.meta.requestStatus !== 'fulfilled') {
      toast.error(res.payload || 'Could not update quantity');
      dispatch(fetchCart());
    }
    setBusy(false);
  };

  const handleRemove = async (item) => {
    if (busy) return;
    setBusy(true);
    const res = await dispatch(removeCartItem(item.id));
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success(`${item.productName} removed from cart`);
    } else {
      toast.error(res.payload || 'Could not remove item');
    }
    setBusy(false);
  };

  const header = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          Your bag
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Shopping cart</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Review your items before heading to checkout.
        </p>
      </div>
      {items.length > 0 && (
        <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {count} {count === 1 ? 'item' : 'items'}
        </span>
      )}
    </div>
  );

  if ((loading || !loaded) && items.length === 0 && !error) {
    return (
      <div>
        {header}
        <Spinner text="Loading your cart…" />
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="alert"
          title="Couldn't load your cart"
          message={error}
          action={(
            <button type="button" className="btn btn-primary" onClick={() => dispatch(fetchCart())}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          )}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="cart"
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Explore the catalogue and find something you like."
          action={(
            <Link to="/products" className="btn btn-primary">
              <Icon name="bag" size={17} /> Browse products
            </Link>
          )}
        />
      </div>
    );
  }

  return (
    <div>
      {header}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="card p-4 sm:p-5">
              <div className="flex gap-4">
                <Link
                  to={`/products/${item.productId}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 sm:h-28 sm:w-28"
                  aria-label={item.productName}
                >
                  <CartItemImage src={item.productImage} alt={item.productName} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/products/${item.productId}`}
                        className="line-clamp-2 font-semibold leading-snug hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {formatPrice(item.productPrice)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      disabled={busy}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      aria-label={`Remove ${item.productName} from cart`}
                      title="Remove item"
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, item.quantity - 1)}
                        disabled={busy || item.quantity <= 1}
                        className="flex h-9 w-9 items-center justify-center rounded-l-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
                        aria-label={`Decrease quantity of ${item.productName}`}
                      >
                        <Icon name="minus" size={15} />
                      </button>
                      <span className="w-9 text-center text-sm font-bold" aria-live="polite">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQuantity(item, item.quantity + 1)}
                        disabled={busy}
                        className="flex h-9 w-9 items-center justify-center rounded-r-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
                        aria-label={`Increase quantity of ${item.productName}`}
                      >
                        <Icon name="plus" size={15} />
                      </button>
                    </div>
                    <p className="text-base font-bold tracking-tight">{formatPrice(item.subtotal)}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="text-lg font-bold">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">
                  Subtotal ({count} {count === 1 ? 'item' : 'items'})
                </dt>
                <dd className="font-medium">{formatPrice(total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Delivery</dt>
                <dd className="font-medium text-emerald-600 dark:text-emerald-400">Free</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold tracking-tight">{formatPrice(total)}</span>
            </div>

            <Link to="/checkout" className="btn btn-primary mt-5 h-12 w-full text-base">
              Proceed to checkout <Icon name="arrowRight" size={18} />
            </Link>
            <Link to="/products" className="btn btn-ghost mt-2 w-full">
              Continue shopping
            </Link>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <p className="flex items-start gap-2">
                <Icon name="shield" size={14} className="mt-0.5 shrink-0 text-indigo-500" />
                Secure checkout with Razorpay or Cash on Delivery
              </p>
              <p className="flex items-start gap-2">
                <Icon name="ticket" size={14} className="mt-0.5 shrink-0 text-indigo-500" />
                Coupon codes can be applied at checkout
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
