import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../AuthContext';

const CATEGORIES = ['books', 'tools', 'electronics', 'sports', 'stationery', 'other'];
const CONDITIONS = ['new', 'good', 'fair'];
const INITIAL_FORM = {
  title: '',
  category: 'books',
  condition: 'good',
  description: '',
  imageUrl: ''
};

// Validate item form fields and return a map of inline field errors.
function validateItemFields(values) {
  const errors = {};
  if (!values.title.trim()) {
    errors.title = 'Title is required';
  }
  if (!CATEGORIES.includes(values.category)) {
    errors.category = 'Choose a valid category';
  }
  if (!CONDITIONS.includes(values.condition)) {
    errors.condition = 'Choose a valid condition';
  }
  if (values.imageUrl.trim()) {
    try {
      const parsed = new URL(values.imageUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.imageUrl = 'Image URL must start with http:// or https://';
      }
    } catch {
      errors.imageUrl = 'Enter a valid image URL';
    }
  }
  return errors;
}

// Render the create or edit item form with inline validation errors.
export default function ItemForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { activeCommunityId } = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  // Load existing item fields when editing an existing listing.
  useEffect(function loadExistingItem() {
    if (!isEdit || !activeCommunityId) {
      setLoading(false);
      return;
    }

    let active = true;

    // Fetch the item to populate the edit form.
    async function fetchItem() {
      setLoading(true);
      setServerError('');
      try {
        const response = await api.get(`/items/${id}`);
        if (active) {
          const item = response.data.item;
          setForm({
            title: item.title || '',
            category: item.category || 'books',
            condition: item.condition || 'good',
            description: item.description || '',
            imageUrl: item.imageUrl || ''
          });
        }
      } catch (requestError) {
        if (active) {
          setServerError(errorMessage(requestError, 'Could not load item'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchItem();
    return function cancelLoad() {
      active = false;
    };
  }, [id, isEdit, activeCommunityId]);

  // Update a form field and clear any inline error for that field.
  function handleChange(event) {
    const { name, value } = event.target;
    setForm(function updateField(current) {
      return { ...current, [name]: value };
    });
    if (fieldErrors[name]) {
      setFieldErrors(function clearError(current) {
        return { ...current, [name]: '' };
      });
    }
  }

  // Validate inputs and submit a create or update request.
  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateItemFields(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setServerError('');
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        condition: form.condition,
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim()
      };
      const response = isEdit
        ? await api.patch(`/items/${id}`, payload)
        : await api.post('/items', payload);
      navigate(`/items/${response.data.item.id}`);
    } catch (requestError) {
      setServerError(errorMessage(requestError, 'Could not save item'));
    } finally {
      setSaving(false);
    }
  }

  if (!activeCommunityId) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">No active community selected</h1>
          <p className="mt-2 text-sm text-slate-600">Select a community before adding or editing items.</p>
          <Link className="mt-5 inline-flex rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white" to="/onboarding">
            Choose community
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit item' : 'Add item'}</h1>
      <p className="mt-1 text-sm text-slate-600">Share something useful with your active community.</p>

      {serverError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <form className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" noValidate onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="item-title">Title</label>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            id="item-title"
            name="title"
            onChange={handleChange}
            placeholder="e.g. Scientific Calculator fx-991EX"
            type="text"
            value={form.title}
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="item-category">Category</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize"
              id="item-category"
              name="category"
              onChange={handleChange}
              value={form.category}
            >
              {CATEGORIES.map(function renderCat(cat) {
                return <option key={cat} value={cat}>{cat}</option>;
              })}
            </select>
            {fieldErrors.category && <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="item-condition">Condition</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize"
              id="item-condition"
              name="condition"
              onChange={handleChange}
              value={form.condition}
            >
              {CONDITIONS.map(function renderCond(cond) {
                return <option key={cond} value={cond}>{cond}</option>;
              })}
            </select>
            {fieldErrors.condition && <p className="mt-1 text-xs text-red-600">{fieldErrors.condition}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="item-description">Description</label>
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            id="item-description"
            name="description"
            onChange={handleChange}
            placeholder="Pickup notes, included accessories, etc."
            rows={4}
            value={form.description}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="item-imageUrl">Image URL (optional)</label>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            id="item-imageUrl"
            name="imageUrl"
            onChange={handleChange}
            placeholder="https://example.com/photo.jpg"
            type="url"
            value={form.imageUrl}
          />
          {fieldErrors.imageUrl && <p className="mt-1 text-xs text-red-600">{fieldErrors.imageUrl}</p>}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            className="rounded-lg bg-campus-600 px-4 py-2 text-sm font-semibold text-white hover:bg-campus-700 disabled:opacity-50"
            disabled={saving}
            type="submit"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create item'}
          </button>
          <Link
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            to={isEdit ? `/items/${id}` : '/my-items'}
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
