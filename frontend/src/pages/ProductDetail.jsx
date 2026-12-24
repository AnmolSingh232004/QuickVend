import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProductById } from '../store/slices/productSlice';
import { addToCart } from '../store/slices/cartSlice';
import { addToWishlist, removeFromWishlist } from '../store/slices/wishlistSlice';
import EmptyState from '../components/EmptyState';
import RatingStars from '../components/RatingStars';
import ReviewSection from '../components/ReviewSection';
import Icon from '../components/Icons';
import { useToast } from '../utils/toast';
import { addRecentlyViewed, formatPrice } from '../utils';

export default function ProductDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { token } = useSelector((s) => s.auth);
  const { items: wishlistItems } = useSelector((s) => s.wishlist);
  const { selectedProduct, detailLoading, detailError, detailProductId } = useSelector((s) => s.products);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(null);
  const [saving, setSaving] = useState(false);
  const [failedImage, setFailedImage] = useState(null);

  const relevant = String(detailProductId) === String(id);
  const product = relevant && selectedProduct && String(selectedProduct.id) === String(id)
    ? selectedProduct
    : null;
  const loading = !relevant || detailLoading;
  const error = relevant ? detailError : null;

  useEffect(() => {
    dispatch(fetchProductById(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (product?.id) addRecentlyViewed(product.id);
  }, [product]);

  const requireLogin = () => {
    if (token) return false;
    navigate('/login', { state: { from: location } });
    return true;
  };

  const handleAdd = async (buyNow) => {
    if (!product || requireLogin() || busy) return;
    setBusy(buyNow ? 'buy' : 'cart');
    const quantity = Math.min(qty, Math.max(1, Math.min(product.stockQuantity ?? 1, 10)));
    const res = await dispatch(addToCart({ productId: product.id, quantity }));
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success(`${product.name} added to cart`);
      if (buyNow) {
        setBusy(null);
        navigate('/checkout');
        return;
      }
    } else {
      toast.error(res.payload || 'Could not add to cart');
    }
    setBusy(null);
  };

  const handleToggleWishlist = async () => {
    if (!product || requireLogin() || saving) return;
    const inWishlist = wishlistItems.some((item) => item.productId === product.id);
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

  if (loading) {
    return (
      <div className="animate-pulse" aria-label="Loading product" role="status">
        <div className="mb-6 h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="card aspect-square bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-4 py-2">
            <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-9 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-8 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-20 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex gap-3 pt-2">
              <div className="h-12 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-12 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <EmptyState
        icon={error ? 'alert' : 'box'}
        title={error ? "Couldn't load this product" : 'Product not found'}
        message={error || 'This product may have been removed or is no longer available.'}
        action={(
          <div className="flex flex-wrap justify-center gap-3">
            {error && (
              <button type="button" className="btn btn-secondary" onClick={() => dispatch(fetchProductById(id))}>
                <Icon name="refresh" size={17} /> Try again
              </button>
            )}
            <Link to="/products" className="btn btn-primary">
              <Icon name="arrowLeft" size={17} /> Back to products
            </Link>
          </div>
        )}
      />
    );
  }

  const inWishlist = wishlistItems.some((item) => item.productId === product.id);
  const stockKnown = typeof product.stockQuantity === 'number';
  const outOfStock = stockKnown && product.stockQuantity <= 0;
  const lowStock = stockKnown && product.stockQuantity > 0 && product.stockQuantity <= 5;
  const maxQty = Math.max(1, Math.min(stockKnown ? product.stockQuantity : 1, 10));
  const quantity = Math.min(qty, maxQty);
  const showImage = product.imageUrl && failedImage !== product.imageUrl;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">Home</Link>
        <Icon name="chevronRight" size={13} className="text-slate-300 dark:text-slate-600" />
        <Link to="/products" className="hover:text-indigo-600 dark:hover:text-indigo-400">Products</Link>
        {product.categoryName && (
          <>
            <Icon name="chevronRight" size={13} className="text-slate-300 dark:text-slate-600" />
            <Link
              to={`/products?categoryId=${product.categoryId}`}
              className="hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {product.categoryName}
            </Link>
          </>
        )}
        <Icon name="chevronRight" size={13} className="text-slate-300 dark:text-slate-600" />
        <span className="max-w-[180px] truncate font-medium text-slate-700 dark:text-slate-200" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="card relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800">
          {showImage ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              decoding="async"
              onError={() => setFailedImage(product.imageUrl)}
              className={`h-full w-full object-cover ${outOfStock ? 'opacity-60 saturate-50' : ''}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400 dark:text-slate-500">
              <Icon name="image" size={48} />
            </div>
          )}
          <div className="absolute left-4 top-4 flex flex-col items-start gap-2">
            {outOfStock && (
              <span className="badge bg-slate-900/85 text-white backdrop-blur dark:bg-slate-100/90 dark:text-slate-900">
                Out of stock
              </span>
            )}
            {lowStock && (
              <span className="badge bg-amber-500 text-white">Only {product.stockQuantity} left</span>
            )}
          </div>
        </div>

        <div>
          {product.categoryName && (
            <Link
              to={`/products?categoryId=${product.categoryId}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
            >
              <Icon name="tag" size={13} /> {product.categoryName}
            </Link>
          )}
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {product.reviewCount > 0 && product.avgRating != null ? (
              <>
                <RatingStars rating={product.avgRating} size={16} showValue count={product.reviewCount} />
                <a href="#reviews" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                  Read reviews
                </a>
              </>
            ) : (
              <a href="#reviews" className="text-sm text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400">
                No reviews yet — be the first to review
              </a>
            )}
          </div>

          <p className="mt-4 text-3xl font-bold tracking-tight">{formatPrice(product.price)}</p>
          <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {product.description || 'No description available.'}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {outOfStock ? (
              <span className="badge bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                <Icon name="alert" size={13} /> Out of stock
              </span>
            ) : lowStock ? (
              <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Icon name="clock" size={13} /> Only {product.stockQuantity} left in stock
              </span>
            ) : (
              <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Icon name="checkCircle" size={13} /> In stock
              </span>
            )}
            {product.sku && (
              <span className="font-mono text-xs text-slate-400 dark:text-slate-500">SKU: {product.sku}</span>
            )}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Quantity</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, quantity - 1))}
                  disabled={outOfStock || quantity <= 1}
                  className="flex h-11 w-11 items-center justify-center rounded-l-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
                  aria-label="Decrease quantity"
                >
                  <Icon name="minus" size={16} />
                </button>
                <span className="w-10 text-center text-sm font-bold" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQty(Math.min(maxQty, quantity + 1))}
                  disabled={outOfStock || quantity >= maxQty}
                  className="flex h-11 w-11 items-center justify-center rounded-r-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
                  aria-label="Increase quantity"
                >
                  <Icon name="plus" size={16} />
                </button>
              </div>
              <span className="text-xs text-slate-400 dark:text-slate-500">Max {maxQty} per order</span>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleAdd(false)}
                disabled={outOfStock || busy !== null}
                className="btn btn-secondary h-12 flex-1 basis-40 text-base"
              >
                <Icon name={busy === 'cart' ? 'loader' : 'cart'} size={18} className={busy === 'cart' ? 'animate-spin' : ''} />
                {busy === 'cart' ? 'Adding…' : 'Add to cart'}
              </button>
              <button
                type="button"
                onClick={() => handleAdd(true)}
                disabled={outOfStock || busy !== null}
                className="btn btn-primary h-12 flex-1 basis-40 text-base"
              >
                <Icon name={busy === 'buy' ? 'loader' : 'arrowRight'} size={18} className={busy === 'buy' ? 'animate-spin' : ''} />
                {busy === 'buy' ? 'Please wait…' : 'Buy now'}
              </button>
              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={saving}
                aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`btn btn-secondary h-12 px-4 ${inWishlist ? 'border-rose-200 text-rose-600 dark:border-rose-900 dark:text-rose-400' : ''}`}
              >
                <Icon name="heart" size={19} className={inWishlist ? 'fill-current' : ''} />
                <span className="hidden sm:inline">{inWishlist ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <div className="mt-6 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Icon name="shield" size={15} className="shrink-0 text-indigo-500" />
                Secure Razorpay payments or Cash on Delivery
              </p>
              <p className="flex items-center gap-2">
                <Icon name="refresh" size={15} className="shrink-0 text-indigo-500" />
                Cancel any time before your order ships
              </p>
            </div>
          </div>
        </div>
      </div>

      <ReviewSection key={product.id} productId={product.id} />
    </div>
  );
}
