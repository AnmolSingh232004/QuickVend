import { useEffect, useRef, useState } from 'react';
import API from '../api/axios';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { TableSkeleton } from '../components/Spinner';
import { apiError, formatPrice } from '../utils';
import { useToast } from '../utils/toast';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

const emptyForm = {
  name: '',
  description: '',
  price: '',
  imageUrl: '',
  sku: '',
  stockQuantity: '10',
  categoryId: '',
};

function ProductThumb({ product }) {
  const [failed, setFailed] = useState(false);
  const show = product.imageUrl && !failed;

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
      {show ? (
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Icon name="image" size={18} className="text-slate-400 dark:text-slate-500" />
      )}
    </div>
  );
}

export default function AdminProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      API.get('/products', { params: { size: 200 } }),
      API.get('/categories'),
    ])
      .then(([productsRes, categoriesRes]) => {
        if (!active) return;
        setProducts(productsRes.data.content || []);
        setCategories(categoriesRes.data || []);
        setLoadError('');
      })
      .catch((err) => {
        if (active) setLoadError(apiError(err, 'Failed to load products'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (showForm && editing) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [showForm, editing]);

  const load = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        API.get('/products', { params: { size: 200 } }),
        API.get('/categories'),
      ]);
      setProducts(productsRes.data.content || []);
      setCategories(categoriesRes.data || []);
      setLoadError('');
    } catch (err) {
      setLoadError(apiError(err, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  };

  const retry = async () => {
    setLoading(true);
    setLoadError('');
    await load();
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const name = form.name.trim();
    const sku = form.sku.trim();
    const price = Number(form.price);
    const stockQuantity = Number(form.stockQuantity);
    if (!name || !sku) {
      toast.error('Name and SKU are required');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      toast.error('Price must be greater than 0');
      return;
    }
    if (String(form.stockQuantity).trim() === '' || !Number.isInteger(stockQuantity) || stockQuantity < 0) {
      toast.error('Stock must be a whole number (0 or more)');
      return;
    }
    const payload = {
      name,
      description: form.description.trim(),
      price,
      imageUrl: form.imageUrl.trim(),
      sku,
      stockQuantity,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
    };
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/admin/products/${editing}`, payload);
        toast.success('Product updated');
      } else {
        await API.post('/admin/products', payload);
        toast.success('Product created');
      }
      resetForm();
      await load();
    } catch (err) {
      toast.error(apiError(err, editing ? 'Failed to update product' : 'Failed to create product'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price ?? '',
      imageUrl: product.imageUrl || '',
      sku: product.sku || '',
      stockQuantity: String(product.stockQuantity ?? 0),
      categoryId: product.categoryId ?? '',
    });
    setEditing(product.id);
    setShowForm(true);
  };

  const handleImageUpload = async (product, file) => {
    if (!file || uploadingId) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error('Use a JPG, PNG, GIF or WebP image');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be 10 MB or smaller');
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    setUploadingId(product.id);
    try {
      const res = await API.post(`/admin/products/${product.id}/image`, fd);
      setProducts((prev) => prev.map((item) => (item.id === product.id ? res.data : item)));
      if (editing === product.id) {
        setForm((prev) => ({ ...prev, imageUrl: res.data.imageUrl || '' }));
      }
      toast.success(`Image updated for ${product.name}`);
    } catch (err) {
      toast.error(apiError(err, 'Image upload failed'));
    } finally {
      setUploadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await API.delete(`/admin/products/${deleteTarget.id}`);
      toast.success(`Product "${deleteTarget.name}" deleted`);
      setProducts((prev) => prev.filter((product) => product.id !== deleteTarget.id));
      if (editing === deleteTarget.id) resetForm();
      setDeleteTarget(null);
    } catch (err) {
      toast.error(apiError(err, 'Failed to delete product'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
            Admin
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add products, update pricing and stock, and upload images.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setForm(emptyForm);
              setEditing(null);
              setShowForm(true);
            }
          }}
          className={showForm ? 'btn btn-secondary' : 'btn btn-primary'}
        >
          <Icon name={showForm ? 'close' : 'plus'} size={17} />
          {showForm ? 'Close form' : 'Add product'}
        </button>
      </div>

      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="card mb-6 scroll-mt-24 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{editing ? 'Edit product' : 'Add product'}</h2>
            {editing && (
              <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                Editing
              </span>
            )}
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="product-name" className="label">Name</label>
              <input
                id="product-name"
                type="text"
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                disabled={saving}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="product-sku" className="label">SKU</label>
              <input
                id="product-sku"
                type="text"
                required
                value={form.sku}
                onChange={(event) => setForm({ ...form, sku: event.target.value })}
                disabled={saving}
                className="input font-mono"
              />
            </div>
            <div>
              <label htmlFor="product-price" className="label">Price (₹)</label>
              <input
                id="product-price"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
                disabled={saving}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="product-stock" className="label">Stock quantity</label>
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                required
                value={form.stockQuantity}
                onChange={(event) => setForm({ ...form, stockQuantity: event.target.value })}
                disabled={saving}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="product-category" className="label">Category</label>
              <select
                id="product-category"
                value={form.categoryId}
                onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                disabled={saving}
                className="input"
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="product-image" className="label">Image URL</label>
              <input
                id="product-image"
                type="url"
                value={form.imageUrl}
                onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                disabled={saving}
                placeholder="https://… or upload after saving"
                className="input"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="product-description" className="label">Description</label>
              <textarea
                id="product-description"
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                disabled={saving}
                className="input resize-y"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? (
                <>
                  <Icon name="loader" size={16} className="animate-spin" /> Saving…
                </>
              ) : editing ? (
                'Update product'
              ) : (
                'Create product'
              )}
            </button>
            <button type="button" onClick={resetForm} disabled={saving} className="btn btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : loadError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load products"
          message={loadError}
          action={
            <button type="button" className="btn btn-primary" onClick={retry}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon="package"
          title="No products yet"
          message="Add your first product to start selling."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setForm(emptyForm);
                setEditing(null);
                setShowForm(true);
              }}
            >
              <Icon name="plus" size={17} /> Add product
            </button>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Stock</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {products.map((product) => {
                const stock = Number(product.stockQuantity) || 0;
                const stockTone =
                  stock <= 0
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : stock <= 5
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300';
                const uploading = uploadingId === product.id;
                return (
                  <tr key={product.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductThumb key={product.imageUrl || 'no-image'} product={product} />
                        <div className="min-w-0">
                          <p className="line-clamp-1 font-semibold">{product.name}</p>
                          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {product.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {product.categoryName || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${stockTone}`}>
                        {stock <= 0 ? 'Out of stock' : stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <label
                          className={`inline-flex cursor-pointer items-center justify-center rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 ${
                            uploading ? 'pointer-events-none opacity-50' : ''
                          }`}
                          title="Upload image"
                        >
                          <span className="sr-only">Upload image for {product.name}</span>
                          <Icon
                            name={uploading ? 'loader' : 'upload'}
                            size={16}
                            className={uploading ? 'animate-spin' : ''}
                          />
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/gif,image/webp"
                            className="sr-only"
                            disabled={uploading}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = '';
                              if (file) handleImageUpload(product, file);
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleEdit(product)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
                          aria-label={`Edit ${product.name}`}
                          title="Edit"
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          aria-label={`Delete ${product.name}`}
                          title="Delete"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this product?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be permanently removed from the catalogue. Products with existing orders can't be deleted.`
            : ''
        }
        confirmLabel="Delete product"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
