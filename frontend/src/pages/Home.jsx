import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchProducts, fetchCategories } from '../store/slices/productSlice';
import { ProductSkeleton } from '../components/Spinner';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import API from '../api/axios';
import { formatPrice, getRecentlyViewed } from '../utils';

const GRID = 'grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:gap-6 lg:grid-cols-4';

const TRUST_POINTS = [
  { icon: 'shield', title: 'Secure payments', text: 'Razorpay UPI, cards & netbanking' },
  { icon: 'banknote', title: 'Cash on Delivery', text: 'Pay when your order arrives' },
  { icon: 'truck', title: 'Order tracking', text: 'Follow every status update' },
  { icon: 'refresh', title: 'Cancel before shipping', text: 'Stock restored automatically' },
];

function categoryMeta(category) {
  const key = `${category.slug || ''} ${category.name || ''}`.toLowerCase();
  if (key.includes('electron')) {
    return { icon: 'creditCard', tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' };
  }
  if (key.includes('cloth')) {
    return { icon: 'bag', tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300' };
  }
  if (key.includes('home') || key.includes('kitchen')) {
    return { icon: 'home', tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' };
  }
  return { icon: 'tag', tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' };
}

function HeroProductCard({ product, large = false }) {
  const [imageError, setImageError] = useState(false);
  const showImage = product.imageUrl && !imageError;

  return (
    <Link
      to={`/products/${product.id}`}
      className={`group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 transition duration-200 hover:-translate-y-1 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/30 ${
        large ? '' : 'shadow-lg'
      }`}
    >
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${large ? 'aspect-[4/5]' : 'aspect-square'}`}>
        {showImage ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading={large ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-400">
            <Icon name="image" size={large ? 36 : 26} />
          </div>
        )}
        {large && (
          <span className="badge absolute left-3 top-3 bg-white/90 text-indigo-700 shadow-sm backdrop-blur dark:bg-slate-900/90 dark:text-indigo-300">
            <Icon name="sparkles" size={13} /> Popular pick
          </span>
        )}
      </div>
      <div className={large ? 'p-4' : 'p-3.5'}>
        {product.categoryName && (
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {product.categoryName}
          </p>
        )}
        <h3 className={`mt-0.5 truncate font-semibold ${large ? 'text-base' : 'text-sm'}`}>{product.name}</h3>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className={`font-bold tracking-tight ${large ? 'text-lg' : 'text-sm'}`}>{formatPrice(product.price)}</span>
          {product.stockQuantity > 0 && product.stockQuantity <= 5 && (
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">Only {product.stockQuantity} left</span>
          )}
        </div>
      </div>
    </Link>
  );
}

function HeroShowcase({ products, loading }) {
  const [primary, secondary] = products;

  if (!primary) {
    if (loading) {
      return (
        <div className="relative mx-auto grid w-full max-w-md grid-cols-5 gap-4 lg:max-w-none" aria-hidden="true">
          <div className="col-span-3 aspect-[4/5] animate-pulse rounded-2xl bg-white/80 shadow-lg dark:bg-slate-800/80" />
          <div className="col-span-2 flex flex-col gap-4 pt-8">
            <div className="aspect-square animate-pulse rounded-2xl bg-white/80 shadow-lg dark:bg-slate-800/80" />
            <div className="h-28 animate-pulse rounded-2xl bg-indigo-200/60 dark:bg-indigo-950/60" />
          </div>
        </div>
      );
    }
    return (
      <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-8 text-white shadow-xl shadow-indigo-600/25 lg:max-w-none">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Icon name="bag" size={28} />
          </span>
          <h3 className="mt-6 text-2xl font-bold tracking-tight">Curated picks, one quick checkout.</h3>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-indigo-100">
            Explore the QuickVend catalogue and check out with Razorpay or Cash on Delivery.
          </p>
          <Link to="/products" className="btn mt-6 bg-white text-indigo-700 hover:bg-indigo-50">
            Browse products <Icon name="arrowRight" size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-indigo-200/50 via-violet-200/40 to-transparent blur-2xl dark:from-indigo-900/40 dark:via-violet-900/20" />
      <div className="relative grid grid-cols-5 gap-4">
        <div className="col-span-3">
          <HeroProductCard product={primary} large />
        </div>
        <div className="col-span-2 flex flex-col gap-4 pt-8">
          {secondary ? (
            <HeroProductCard product={secondary} />
          ) : (
            <div className="card p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Icon name="truck" size={18} />
              </span>
              <p className="mt-3 text-sm font-bold">Track every order</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">From pending to delivered.</p>
            </div>
          )}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white shadow-lg shadow-indigo-600/20">
            <Icon name="shield" size={20} className="text-indigo-100" />
            <p className="mt-2.5 text-sm font-bold">Secure checkout</p>
            <p className="mt-1 text-xs leading-relaxed text-indigo-100">Razorpay payments & Cash on Delivery.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const dispatch = useDispatch();
  const { products, categories, loading, loaded, error } = useSelector((s) => s.products);
  const [recentProducts, setRecentProducts] = useState([]);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    dispatch(fetchProducts());
    dispatch(fetchCategories());
  }, [dispatch, retryKey]);

  useEffect(() => {
    const ids = getRecentlyViewed();
    if (ids.length === 0) return undefined;
    let active = true;
    API.get('/products/batch', { params: { ids: ids.join(',') } })
      .then((res) => {
        if (!active) return;
        const byId = new Map((res.data || []).map((product) => [product.id, product]));
        const ordered = ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 4);
        setRecentProducts(ordered);
      })
      .catch(() => {
        /* recently viewed is a nice-to-have */
      });
    return () => {
      active = false;
    };
  }, []);

  const showSkeleton = loading || (!loaded && !error);
  const featured = products.slice(0, 8);
  const categoriesLoading = (loading || !loaded) && !error;

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-50 via-white to-violet-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-800/20" />
        <div className="relative grid items-center gap-12 p-6 sm:p-10 lg:grid-cols-2 lg:gap-8 lg:p-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/80 px-3 py-1 text-xs font-semibold text-indigo-700 backdrop-blur dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Icon name="sparkles" size={14} /> Curated everyday essentials
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              Everything you need,{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                at your fingertips.
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
              Shop tech, clothing and home picks with secure Razorpay checkout, cash on delivery and
              clear order tracking from pending to delivered.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-primary h-12 px-6 text-base">
                Shop all products <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/products?sort=newest" className="btn btn-secondary h-12 px-6 text-base">
                New arrivals
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="checkCircle" size={16} className="text-emerald-500" /> Secure Razorpay payments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="checkCircle" size={16} className="text-emerald-500" /> Cash on Delivery
              </span>
            </div>
          </div>
          <HeroShowcase products={products} loading={showSkeleton} />
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Why shop with QuickVend">
        {TRUST_POINTS.map((point) => (
          <div key={point.title} className="card flex items-start gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Icon name={point.icon} size={19} />
            </span>
            <div>
              <p className="text-sm font-semibold">{point.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{point.text}</p>
            </div>
          </div>
        ))}
      </section>

      {(categories.length > 0 || categoriesLoading) && (
        <section id="categories" className="mt-14 scroll-mt-24">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Browse</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Shop by category</h2>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 sm:inline-flex">
              View all products <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {categories.length > 0
              ? categories.map((category) => {
                  const meta = categoryMeta(category);
                  return (
                    <Link
                      key={category.id}
                      to={`/products?categoryId=${category.id}`}
                      className="group card flex flex-col p-5 transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md dark:hover:border-indigo-800"
                    >
                      <div className="flex items-start justify-between">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${meta.tone}`}>
                          <Icon name={meta.icon} size={21} />
                        </span>
                        <Icon
                          name="arrowRight"
                          size={17}
                          className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600"
                        />
                      </div>
                      <h3 className="mt-4 font-bold">{category.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                        {category.description || 'Explore products in this category'}
                      </p>
                      <span className="mt-4 text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                        Shop now
                      </span>
                    </Link>
                  );
                })
              : [1, 2, 3].map((item) => (
                  <div key={item} className="card animate-pulse p-5">
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="mt-4 h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="mt-2 h-3 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                ))}
          </div>
        </section>
      )}

      {recentProducts.length > 0 && (
        <section className="mt-14">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Pick up where you left off</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Recently viewed</h2>
          </div>
          <div className={GRID}>
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Handpicked</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Featured products</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Favourite picks from across the QuickVend catalogue.
            </p>
          </div>
          <Link to="/products" className="hidden items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 sm:inline-flex">
            View all <Icon name="arrowRight" size={16} />
          </Link>
        </div>

        {showSkeleton ? (
          <div className={GRID}>
            {[...Array(8)].map((_, index) => (
              <ProductSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon="alert"
            title="Couldn't load products"
            message={error}
            action={(
              <button type="button" className="btn btn-primary" onClick={() => setRetryKey((key) => key + 1)}>
                <Icon name="refresh" size={17} /> Try again
              </button>
            )}
          />
        ) : featured.length === 0 ? (
          <EmptyState
            icon="box"
            title="No products yet"
            message="New products will appear here as soon as they are added."
          />
        ) : (
          <div className={GRID}>
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-10 text-center text-white sm:px-12 sm:py-12 dark:border dark:border-slate-800">
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative">
          <Icon name="sparkles" size={24} className="mx-auto text-indigo-300" />
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Ready to find something you&apos;ll love?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
            Browse the full catalogue, save favourites to your wishlist and check out in seconds.
          </p>
          <Link to="/products" className="btn mt-6 bg-white text-indigo-700 hover:bg-indigo-50">
            Start shopping <Icon name="arrowRight" size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
}
