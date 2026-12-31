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
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-3xl font-black tracking-tight text-white">Catálogo de Hardware</h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Buscar peça (ex: Ryzen, RTX, AM5...)"
            className="w-full rounded-full border border-surface-border bg-surface-card px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft sm:w-72"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-full border border-surface-border bg-surface-card px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
          >
            <option value="default">Ordenar: Padrão</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="rating">Melhor avaliado</option>
          </select>
        </div>
      </div>

      {/* Navegue por categoria */}
      <section className="mb-10">
        <h3 className="mb-4 text-lg font-bold text-white">
          Navegue por categoria
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleClearFilters}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft ${
              selectedDepartment === 'todos' && selectedCategory === 'todos'
                ? 'border-brand-soft bg-brand text-white'
                : 'border-surface-border bg-surface-card text-brand-light hover:border-brand-soft/60 hover:bg-surface-elevated hover:text-white'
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
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft ${
                  isActive
                    ? 'border-brand-soft bg-brand text-white'
                    : 'border-surface-border bg-surface-card text-brand-light hover:border-brand-soft/60 hover:bg-surface-elevated hover:text-white'
                }`}
              >
                <span className="inline-block first-letter:uppercase">{cat.replace(/-/g, ' ')}</span>
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-surface-border bg-surface-card px-6 py-16 text-center text-base text-brand-light/80">
          Nenhum produto encontrado para "{searchQuery || selectedCategory || selectedDepartment}".
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
