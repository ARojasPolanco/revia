'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ListingCard } from '@/components/ListingCard';
import { Stagger, StaggerItem } from '@/components/Motion';
import { PageHeader } from '@/components/PageHeader';
import { ApiError, apiFetch } from '@/lib/api';
import { CONDITION_OPTIONS, type Category, type Listing } from '@/lib/listings';

interface Filters {
  q: string;
  categoryId: string;
  condition: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
}

function filtersFromSearch(search: string): Filters {
  const params = new URLSearchParams(search);

  return {
    q: params.get('q') ?? '',
    categoryId: params.get('categoryId') ?? '',
    condition: params.get('condition') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    sort: params.get('sort') ?? 'recent',
  };
}

const emptyFilters: Filters = {
  q: '',
  categoryId: '',
  condition: '',
  minPrice: '',
  maxPrice: '',
  sort: 'recent',
};

const inputClass =
  'mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-teal-600';
const labelClass = 'text-xs font-medium uppercase tracking-wide text-neutral-500';

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-12">
          <PageHeader
            description="Artículos de segunda mano en Bahía Blanca."
            title="Publicaciones"
          />
          <p className="text-sm text-neutral-500">Cargando publicaciones.</p>
        </main>
      }
    >
      <ListingsContent />
    </Suspense>
  );
}

function ListingsContent() {
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? '';
  const urlFilters = useMemo(() => filtersFromSearch(search), [search]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [draft, setDraft] = useState<Filters>(urlFilters);
  const [applied, setApplied] = useState<Filters>(urlFilters);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/categories')
      .then((data) => setCategories(data.categories))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, []);

  useEffect(() => {
    setDraft(urlFilters);
    setApplied(urlFilters);
  }, [urlFilters]);

  const selectedCategory = useMemo(() => {
    if (!applied.categoryId) {
      return null;
    }

    for (const category of categories) {
      if (category.id === applied.categoryId) {
        return { parent: category, child: null };
      }

      const child = category.children?.find((item) => item.id === applied.categoryId);

      if (child) {
        return { parent: category, child };
      }
    }

    return null;
  }, [applied.categoryId, categories]);

  const isParentView = Boolean(selectedCategory && !selectedCategory.child);
  const categoryLoading = Boolean(applied.categoryId) && categoriesLoading;

  const activeFilterCount =
    [applied.q, applied.categoryId, applied.condition, applied.minPrice, applied.maxPrice].filter(
      Boolean
    ).length + (applied.sort !== 'recent' ? 1 : 0);

  const load = useCallback(async (filters: Filters) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('limit', '24');
      params.set('sort', filters.sort);

      if (filters.q) params.set('q', filters.q);
      if (filters.categoryId) params.set('categoryId', filters.categoryId);
      if (filters.condition) params.set('condition', filters.condition);
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);

      const data = await apiFetch<{ listings: Listing[] }>(`/listings?${params.toString()}`);
      setListings(data.listings);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'No se pudieron cargar las publicaciones'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isParentView || categoryLoading) {
      return;
    }

    void load(applied);
  }, [applied, load, isParentView, categoryLoading]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApplied({ ...draft });
    setFiltersOpen(false);
  }

  function resetFilters() {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
  }

  const pageTitle = selectedCategory
    ? selectedCategory.child
      ? selectedCategory.child.name
      : selectedCategory.parent.name
    : 'Publicaciones';
  const pageDescription = selectedCategory
    ? selectedCategory.child
      ? `Publicaciones en ${selectedCategory.parent.name}.`
      : 'Elegí una subcategoría para ver las publicaciones.'
    : 'Artículos de segunda mano en Bahía Blanca.';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-12">
      <PageHeader description={pageDescription} title={pageTitle} />

      {categoryLoading ? (
        <p className="text-sm text-neutral-500">Cargando categorías…</p>
      ) : isParentView && selectedCategory ? (
        <section className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedCategory.parent.children?.map((child) => (
              <Link
                className="group flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                href={`/publicaciones?categoryId=${child.id}`}
                key={child.id}
              >
                <span className="text-sm font-bold text-neutral-900">{child.name}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700"
                  strokeWidth={1.8}
                />
              </Link>
            ))}
          </div>

          {!selectedCategory.parent.children?.length ? (
            <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
              No hay subcategorías disponibles.
            </p>
          ) : null}

          <Link
            className="w-fit text-sm font-semibold text-teal-700 hover:text-teal-800"
            href="/publicaciones"
          >
            Ver todas las publicaciones
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-6">
          {selectedCategory?.child ? (
            <Link
              className="w-fit text-sm font-semibold text-teal-700 hover:text-teal-800"
              href={`/publicaciones?categoryId=${selectedCategory.parent.id}`}
            >
              ← Volver a {selectedCategory.parent.name}
            </Link>
          ) : null}

          <div
            className={`flex flex-col gap-3 ${selectedCategory?.child ? 'order-2 lg:order-1' : ''}`}
          >
            <button
              aria-expanded={filtersOpen}
              className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 shadow-sm lg:hidden"
              onClick={() => setFiltersOpen((value) => !value)}
              type="button"
            >
              <span>
                Filtros
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 text-neutral-500 transition-transform ${
                  filtersOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.8}
              />
            </button>

            <form
              className={`gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid lg:grid-cols-3 ${
                filtersOpen ? 'grid' : 'hidden lg:grid'
              }`}
              onSubmit={handleSubmit}
            >
              <label className="flex flex-col sm:col-span-2 lg:col-span-1">
                <span className={labelClass}>Buscar</span>
                <input
                  className={inputClass}
                  value={draft.q}
                  onChange={(event) => setDraft({ ...draft, q: event.target.value })}
                  placeholder="Campera, bicicleta, heladera…"
                />
              </label>

              <label className="flex flex-col">
                <span className={labelClass}>Rubro</span>
                <select
                  className={inputClass}
                  value={draft.categoryId}
                  onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })}
                >
                  <option value="">Todos</option>
                  {categories.map((category) => (
                    <optgroup key={category.id} label={category.name}>
                      <option value={category.id}>Todo {category.name}</option>
                      {category.children?.map((child) => (
                        <option key={child.id} value={child.id}>
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label className="flex flex-col">
                <span className={labelClass}>Estado</span>
                <select
                  className={inputClass}
                  value={draft.condition}
                  onChange={(event) => setDraft({ ...draft, condition: event.target.value })}
                >
                  <option value="">Todos</option>
                  {CONDITION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col">
                <span className={labelClass}>Precio mínimo</span>
                <input
                  className={inputClass}
                  type="number"
                  min={0}
                  value={draft.minPrice}
                  onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })}
                  placeholder="0"
                />
              </label>

              <label className="flex flex-col">
                <span className={labelClass}>Precio máximo</span>
                <input
                  className={inputClass}
                  type="number"
                  min={0}
                  value={draft.maxPrice}
                  onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })}
                  placeholder="Sin límite"
                />
              </label>

              <label className="flex flex-col">
                <span className={labelClass}>Orden</span>
                <select
                  className={inputClass}
                  value={draft.sort}
                  onChange={(event) => setDraft({ ...draft, sort: event.target.value })}
                >
                  <option value="recent">Más recientes</option>
                  <option value="price_asc">Menor precio</option>
                  <option value="price_desc">Mayor precio</option>
                </select>
              </label>

              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
                <button
                  className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white"
                  type="submit"
                >
                  Buscar
                </button>
                <button
                  className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-800"
                  type="button"
                  onClick={resetFilters}
                >
                  Limpiar
                </button>
              </div>
            </form>
          </div>

          <div
            className={`flex flex-col gap-4 ${selectedCategory?.child ? 'order-1 lg:order-2' : ''}`}
          >
            {loading ? <p className="text-sm text-neutral-500">Cargando publicaciones…</p> : null}

            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {!loading && !error && listings.length === 0 ? (
              <p className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
                No encontramos publicaciones con esos filtros.
              </p>
            ) : null}

            <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <StaggerItem key={listing.id}>
                  <ListingCard listing={listing} />
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      )}
    </main>
  );
}
