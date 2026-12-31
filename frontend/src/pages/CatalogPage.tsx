import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { type Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface CatalogPageProps {
  products: Product[];
  favoriteIds: number[];
  onToggleFavorite: (productId: number) => void;
}

const DEPARTMENT_GROUPS: Record<string, { label: string; categories: string[] }> = {
  hardware: {
    label: 'Hardware',
    categories: ['processadores', 'placas-mae', 'placas-de-video', 'memorias', 'fontes', 'coolers'],
  },
  armazenamento: {
    label: 'Armazenamento',
    categories: ['armazenamento'],
  },
  perifericos: {
    label: 'Periféricos',
    categories: ['monitores', 'teclados', 'mouses', 'mousepads'],
  },
  outros: {
    label: 'Outros',
    categories: ['gabinetes', 'mesas'],
  },
};

export function CatalogPage({
  products,
  favoriteIds,
  onToggleFavorite,
}: CatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>(
    'default'
  );

  const selectedDepartment = searchParams.get('departamento') ?? 'todos';
  const selectedCategory = searchParams.get('categoria') ?? 'todos';
  const searchQuery = searchParams.get('busca') ?? '';

  const categories = Array.from(new Set(products.map((p) => p.category)));

  function handleClearFilters() {
    const next = new URLSearchParams(searchParams);
    next.delete('departamento');
    next.delete('categoria');
    setSearchParams(next);
  }

  function handleSelectCategory(cat: string) {
    const next = new URLSearchParams(searchParams);
    next.delete('departamento');
    next.set('categoria', cat);
    setSearchParams(next);
  }

  function handleSearchChange(value: string) {
    const next = new URLSearchParams(searchParams);
    if (!value.trim()) {
      next.delete('busca');
    } else {
      next.set('busca', value);
    }
    setSearchParams(next);
  }

  const departmentCategories =
    selectedDepartment !== 'todos'
      ? (DEPARTMENT_GROUPS[selectedDepartment]?.categories ?? [])
      : null;

  const filtered = products
    .filter((product) => {
      const matchesDepartment =
        !departmentCategories || departmentCategories.includes(product.category);

      const matchesCategory =
        selectedCategory === 'todos' || product.category === selectedCategory;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      return matchesDepartment && matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return (b.avgRating ?? 0) - (a.avgRating ?? 0);
      return 0;
    });

  return (
    <main className="mx-auto max-w-7xl p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold text-white">Catálogo de Hardware</h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Buscar peça (ex: Ryzen, RTX, AM5...)"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-brand-soft sm:w-64"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-soft"
          >
            <option value="default">Ordenar: Padrão</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="rating">Melhor avaliado</option>
          </select>
        </div>
      </div>

      {/* Navegue por categoria */}
      <section className="mb-5">
        <h3 className="mb-3 text-base font-semibold text-slate-200">
          Navegue por categoria
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleClearFilters}
            className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-wide transition ${
              selectedDepartment === 'todos' && selectedCategory === 'todos'
                ? 'border border-brand-soft bg-brand/25 text-brand-light'
                : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-brand-hover hover:text-brand-light'
            }`}
          >
            Todos
          </button>

          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-wide transition ${
                  isActive
                    ? 'border border-brand-soft bg-brand/25 text-brand-light'
                    : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-brand-hover hover:text-brand-light'
                }`}
              >
                {cat.replace(/-/g, ' ')}
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
          Nenhum produto encontrado para "{searchQuery || selectedCategory || selectedDepartment}".
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favoriteIds.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </main>
  );
}
