import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts, fetchCategories } from '../store/slices/productSlice';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { ProductSkeleton } from '../components/Spinner';

const PAGE_SIZE = 12;
const GRID = 'grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:gap-6 lg:grid-cols-3';
const SORTS = [
  { value: 'name', label: 'Name: A to Z' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest first' },
];
const SORT_VALUES = new Set(SORTS.map((option) => option.value));

function buildApiParams(queryString) {
  const params = new URLSearchParams(queryString);
  const page = Math.max(0, parseInt(params.get('page') || '0', 10) || 0);
  const sort = SORT_VALUES.has(params.get('sort')) ? params.get('sort') : 'name';
  const apiParams = { page, size: PAGE_SIZE, sort };
  ['search', 'categoryId', 'minPrice', 'maxPrice'].forEach((key) => {
    const value = params.get(key);
    if (value) apiParams[key] = value;
  });
  return apiParams;
}

function pageNumbers(totalPages, currentPage) {
  const pages = [];
  for (let page = 0; page < totalPages; page += 1) {
    if (page === 0 || page === totalPages - 1 || Math.abs(page - currentPage) <= 1) {
      pages.push(page);
    } else if (pages[pages.length - 1] !== 'ellipsis') {
      pages.push('ellipsis');
    }
  }
  return pages;
}

export default function Products() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, loading, loaded, error, totalPages, currentPage, totalElements } = useSelector(
    (s) => s.products
  );
  const [showFilters, setShowFilters] = useState(false);

  const queryString = searchParams.toString();
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = SORT_VALUES.has(searchParams.get('sort')) ? searchParams.get('sort') : 'name';
  const hasFilters = Boolean(search || categoryId || minPrice || maxPrice || sort !== 'name');
  const activeCategory = categories.find((category) => String(category.id) === categoryId);

  useEffect(() => {
    dispatch(fetchProducts(buildApiParams(queryString)));
  }, [dispatch, queryString]);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const updateParams = (patch, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage && !('page' in patch)) next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams({});

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('search') || '').trim();
    updateParams({ search: value });
  };

  const handlePrice = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const min = String(data.get('minPrice') || '').trim();
    const max = String(data.get('maxPrice') || '').trim();
    updateParams({ minPrice: min, maxPrice: max });
  };

  const goToPage = (page) => {
    updateParams({ page: page === 0 ? '' : page }, { resetPage: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showSkeleton = loading || (!loaded && !error);
  const filtersBody = (
    <>
      <div className="card p-4">
        <h2 className="text-sm font-bold">Categories</h2>
        <div className="mt-3 space-y-1">
          <button
            type="button"
            onClick={() => updateParams({ categoryId: '' })}
            aria-pressed={!categoryId}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
              !categoryId
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
            }`}
          >
            All categories
            {!categoryId && <Icon name="check" size={15} />}
          </button>
          {categories.map((category) => {
            const active = categoryId === String(category.id);
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => updateParams({ categoryId: category.id })}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="truncate">{category.name}</span>
                {active && <Icon name="check" size={15} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card p-4">
        <h2 className="text-sm font-bold">Price range</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Enter amounts in ₹</p>
        <form key={`${minPrice}:${maxPrice}`} onSubmit={handlePrice} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="min-price" className="label text-xs">Min</label>
              <input
                id="min-price"
                name="minPrice"
                type="number"
                min="0"
                step="0.01"
                defaultValue={minPrice}
                placeholder="0"
                className="input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="max-price" className="label text-xs">Max</label>
              <input
                id="max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="0.01"
                defaultValue={maxPrice}
                placeholder="Any"
                className="input px-3 py-2"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-secondary w-full py-2 text-xs">
            Apply price range
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Catalogue</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {activeCategory ? activeCategory.name : 'All products'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Search, filter by category or price, and sort to find what you need.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <button
            type="button"
            onClick={() => setShowFilters((open) => !open)}
            className="btn btn-secondary w-full justify-between lg:hidden"
            aria-expanded={showFilters}
            aria-controls="product-filters"
          >
            <span className="inline-flex items-center gap-2">
              <Icon name="filter" size={16} /> Filters
            </span>
            <Icon name="chevronDown" size={16} className={`transition ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <div id="product-filters" className={`${showFilters ? 'grid' : 'hidden'} gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-1`}>
            {filtersBody}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <form onSubmit={handleSearch} className="flex flex-1 gap-2" role="search">
              <div className="relative flex-1">
                <label htmlFor="catalog-search" className="sr-only">Search products</label>
                <Icon
                  name="search"
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  key={search}
                  id="catalog-search"
                  name="search"
                  type="search"
                  defaultValue={search}
                  placeholder="Search products…"
                  className="input pl-10"
                />
              </div>
              <button type="submit" className="btn btn-primary shrink-0">Search</button>
            </form>
            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="sr-only">Sort products</label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(event) => updateParams({ sort: event.target.value === 'name' ? '' : event.target.value })}
                className="input w-full py-2.5 sm:w-52"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-slate-500 dark:text-slate-400" aria-live="polite">
              {loaded && !error && !showSkeleton
                ? `${totalElements} ${totalElements === 1 ? 'product' : 'products'} found`
                : 'Loading products…'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                <Icon name="close" size={14} /> Clear filters
              </button>
            )}
          </div>

          {showSkeleton ? (
            <div className={GRID}>
              {[...Array(6)].map((_, index) => (
                <ProductSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon="alert"
              title="Couldn't load products"
              message={error}
              action={(
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => dispatch(fetchProducts(buildApiParams(queryString)))}
                >
                  <Icon name="refresh" size={17} /> Try again
                </button>
              )}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon="search"
              title="No products found"
              message="Try a different search term or clear some filters to see more products."
              action={hasFilters ? (
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : undefined}
            />
          ) : (
            <>
              <div className={GRID}>
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="Product pages">
                  <button
                    type="button"
                    onClick={() => goToPage(Math.max(0, currentPage - 1))}
                    disabled={currentPage === 0}
                    className="btn btn-secondary h-9 px-3"
                    aria-label="Previous page"
                  >
                    <Icon name="chevronLeft" size={16} />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  {pageNumbers(totalPages, currentPage).map((page, index) =>
                    page === 'ellipsis' ? (
                      <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-slate-400">…</span>
                    ) : (
                      <button
                        key={page}
                        type="button"
                        onClick={() => goToPage(page)}
                        aria-label={`Page ${page + 1}`}
                        aria-current={page === currentPage ? 'page' : undefined}
                        className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-semibold transition ${
                          page === currentPage
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {page + 1}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => goToPage(Math.min(totalPages - 1, currentPage + 1))}
                    disabled={currentPage >= totalPages - 1}
                    className="btn btn-secondary h-9 px-3"
                    aria-label="Next page"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <Icon name="chevronRight" size={16} />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
