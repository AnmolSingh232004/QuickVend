import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../store/slices/cartSlice';
import { addToWishlist, removeFromWishlist } from '../store/slices/wishlistSlice';
import { useToast } from '../utils/toast';
import { formatPrice } from '../utils';
import Icon from './Icons';
import RatingStars from './RatingStars';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { token } = useSelector((s) => s.auth);
  const { items: wishlist } = useSelector((s) => s.wishlist);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageError, setImageError] = useState(false);

  const inWishlist = wishlist.some((item) => item.productId === product.id);
  const stockKnown = typeof product.stockQuantity === 'number';
  const outOfStock = stockKnown && product.stockQuantity <= 0;
  const lowStock = stockKnown && product.stockQuantity > 0 && product.stockQuantity <= 5;
  const showImage = product.imageUrl && !imageError;

  const requireLogin = () => {
    if (token) return false;
    navigate('/login', { state: { from: location } });
    return true;
  };

  const handleAdd = async () => {
    if (requireLogin() || adding || outOfStock) return;
    setAdding(true);
    const res = await dispatch(addToCart({ productId: product.id, quantity: 1 }));
    setAdding(false);
    if (res.meta.requestStatus === 'fulfilled') toast.success(`${product.name} added to cart`);
    else toast.error(res.payload || 'Could not add to cart');
  };

  const handleWishlist = async () => {
    if (requireLogin() || saving) return;
    setSaving(true);
    const res = inWishlist
      ? await dispatch(removeFromWishlist(product.id))
      : await dispatch(addToWishlist(product.id));
    setSaving(false);
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success(inWishlist ? 'Removed from wishlist' : 'Saved to wishlist');
    } else {
      toast.error(res.payload || 'Could not update wishlist');
    }
  };

  return (
    <article className="group card flex flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/70 dark:hover:shadow-black/30">
      <div className="relative">
        <Link
          to={`/products/${product.id}`}
          className="block aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800"
          aria-label={product.name}
        >
          {showImage ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
              className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${outOfStock ? 'opacity-60 saturate-50' : ''}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400 dark:text-slate-500">
              <Icon name="image" size={34} />
            </div>
          )}
        </Link>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {outOfStock && (
            <span className="badge bg-slate-900/85 text-white backdrop-blur dark:bg-slate-100/90 dark:text-slate-900">
              Out of stock
            </span>
          )}
          {lowStock && (
            <span className="badge bg-amber-500 text-white">Only {product.stockQuantity} left</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleWishlist}
          disabled={saving}
          aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 ${
            inWishlist
              ? 'border-rose-200 bg-white text-rose-500 dark:border-rose-900 dark:bg-slate-900'
              : 'border-slate-200/80 bg-white/90 text-slate-500 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300'
          }`}
        >
          <Icon name="heart" size={17} className={inWishlist ? 'fill-current' : ''} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.categoryName && (
          <p className="mb-1 truncate text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            {product.categoryName}
          </p>
        )}
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 text-sm font-semibold leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 sm:text-[15px]"
        >
          {product.name}
        </Link>
        {product.avgRating != null && product.reviewCount > 0 && (
          <div className="mt-1.5 flex items-center gap-1">
            <RatingStars rating={product.avgRating} size={12} />
            <span className="text-xs text-slate-500 dark:text-slate-400">({product.reviewCount})</span>
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-base font-bold tracking-tight sm:text-lg">{formatPrice(product.price)}</span>
          <button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock || adding}
            className="btn btn-primary h-9 w-9 shrink-0 p-0"
            aria-label={`Add ${product.name} to cart`}
            title={outOfStock ? 'Out of stock' : 'Add to cart'}
          >
            <Icon name={adding ? 'loader' : 'plus'} size={17} className={adding ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>
    </article>
  );
}
