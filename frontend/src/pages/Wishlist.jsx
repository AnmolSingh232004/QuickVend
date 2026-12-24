import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchWishlist, removeFromWishlist } from '../store/slices/wishlistSlice';
import { addToCart } from '../store/slices/cartSlice';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { ProductSkeleton } from '../components/Spinner';
import { formatPrice } from '../utils';
import { useToast } from '../utils/toast';

function WishlistCard({ item, adding, removing, onAdd, onRemove }) {
  const [imageError, setImageError] = useState(false);
  const showImage = item.productImage && !imageError;

  return (
    <article className="card group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/70 dark:hover:shadow-black/30">
      <div className="relative">
        <Link
          to={`/products/${item.productId}`}
          className="block aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800"
          aria-label={item.productName}
        >
          {showImage ? (
            <img
              src={item.productImage}
              alt={item.productName}
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400 dark:text-slate-500">
              <Icon name="image" size={34} />
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => onRemove(item)}
          disabled={removing}
          aria-label={`Remove ${item.productName} from wishlist`}
          title="Remove from wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-rose-200 bg-white text-rose-500 shadow-sm transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:bg-slate-900 dark:hover:bg-rose-950/40"
        >
          <Icon name={removing ? 'loader' : 'trash'} size={16} className={removing ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link
          to={`/products/${item.productId}`}
          className="line-clamp-2 text-sm font-semibold leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 sm:text-[15px]"
        >
          {item.productName}
        </Link>
        <p className="mt-1.5 text-base font-bold tracking-tight sm:text-lg">
          {formatPrice(item.productPrice)}
        </p>
        <button
          type="button"
          onClick={() => onAdd(item)}
          disabled={adding}
          className="btn btn-primary mt-4 h-10 w-full"
        >
          <Icon name={adding ? 'loader' : 'cart'} size={16} className={adding ? 'animate-spin' : ''} />
          {adding ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

export default function Wishlist() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { items, loading, loaded, error } = useSelector((s) => s.wishlist);
  const [addingId, setAddingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleAdd = async (item) => {
    if (addingId) return;
    setAddingId(item.productId);
    const res = await dispatch(addToCart({ productId: item.productId, quantity: 1 }));
    setAddingId(null);
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success(`${item.productName} added to cart`);
    } else {
      toast.error(res.payload || 'Could not add to cart');
    }
  };

  const handleRemove = async (item) => {
    if (removingId) return;
    setRemovingId(item.productId);
    const res = await dispatch(removeFromWishlist(item.productId));
    setRemovingId(null);
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success(`${item.productName} removed from wishlist`);
    } else {
      toast.error(res.payload || 'Could not remove from wishlist');
    }
  };

  const header = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          Saved for later
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">My wishlist</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Keep track of products you love and add them to your cart anytime.
        </p>
      </div>
      {items.length > 0 && (
        <span className="badge bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      )}
    </div>
  );

  if (!loaded && loading) {
    return (
      <div>
        {header}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[...Array(4)].map((_, index) => (
            <ProductSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="alert"
          title="Couldn't load your wishlist"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={() => dispatch(fetchWishlist())}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="heart"
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it here for later."
          action={
            <Link to="/products" className="btn btn-primary">
              <Icon name="bag" size={17} /> Browse products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {header}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <WishlistCard
            key={item.id ?? item.productId}
            item={item}
            adding={addingId === item.productId}
            removing={removingId === item.productId}
            onAdd={handleAdd}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </div>
  );
}
