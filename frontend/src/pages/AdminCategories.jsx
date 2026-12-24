import { useEffect, useState } from 'react';
import API from '../api/axios';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { TableSkeleton } from '../components/Spinner';
import { apiError, formatDate } from '../utils';
import { useToast } from '../utils/toast';

const emptyForm = { name: '', description: '' };

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    API.get('/categories')
      .then((res) => {
        if (!active) return;
        setCategories(res.data);
        setLoadError('');
      })
      .catch((err) => {
        if (active) setLoadError(apiError(err, 'Failed to load categories'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await API.get('/categories');
      setCategories(res.data);
    } catch (err) {
      setLoadError(apiError(err, 'Failed to load categories'));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const name = form.name.trim();
    if (!name) {
      toast.error('Category name is required');
      return;
    }
    setSaving(true);
    const payload = { name, description: form.description.trim() };
    try {
      if (editing) {
        await API.put(`/admin/categories/${editing}`, payload);
        toast.success('Category updated');
      } else {
        await API.post('/admin/categories', payload);
        toast.success('Category created');
      }
      resetForm();
      await load();
    } catch (err) {
      toast.error(apiError(err, editing ? 'Failed to update category' : 'Failed to create category'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category) => {
    setForm({ name: category.name, description: category.description || '' });
    setEditing(category.id);
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await API.delete(`/admin/categories/${deleteTarget.id}`);
      toast.success(`Category "${deleteTarget.name}" deleted`);
      setCategories((prev) => prev.filter((category) => category.id !== deleteTarget.id));
      if (editing === deleteTarget.id) resetForm();
      setDeleteTarget(null);
    } catch (err) {
      toast.error(apiError(err, 'Failed to delete category'));
    } finally {
      setDeleting(false);
    }
  };

  const header = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
        Admin
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Categories</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Group products so shoppers can browse your catalogue easily.
      </p>
    </div>
  );

  return (
    <div>
      {header}

      <form onSubmit={handleSubmit} noValidate className="card mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{editing ? 'Edit category' : 'Add category'}</h2>
          {editing && (
            <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              Editing
            </span>
          )}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
          <div>
            <label htmlFor="category-name" className="label">Name</label>
            <input
              id="category-name"
              type="text"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              disabled={saving}
              placeholder="e.g. Electronics"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="category-description" className="label">Description</label>
            <input
              id="category-description"
              type="text"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              disabled={saving}
              placeholder="Short description (optional)"
              className="input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary shrink-0">
              {saving ? (
                <>
                  <Icon name="loader" size={16} className="animate-spin" /> Saving…
                </>
              ) : editing ? (
                'Update'
              ) : (
                <>
                  <Icon name="plus" size={17} /> Add
                </>
              )}
            </button>
            {editing && (
              <button type="button" onClick={resetForm} disabled={saving} className="btn btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>

      {loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : loadError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load categories"
          message={loadError}
          action={
            <button type="button" className="btn btn-primary" onClick={load}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="tag"
          title="No categories yet"
          message="Add your first category using the form above."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Slug</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Created</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-semibold">{category.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {category.slug}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500 dark:text-slate-400">
                    {category.description || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(category.createdAt) || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(category)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
                        aria-label={`Edit ${category.name}`}
                        title="Edit"
                      >
                        <Icon name="edit" size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(category)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        aria-label={`Delete ${category.name}`}
                        title="Delete"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this category?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. Products in this category will no longer show a category.`
            : ''
        }
        confirmLabel="Delete category"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
