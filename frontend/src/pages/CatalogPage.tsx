import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { type Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface CatalogPageProps {
  products: Product[];
  categories: string[];
}

export function CatalogPage({ products, categories }: CatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('categoria') ?? 'todos';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>(
    'default'
  );

  function handleSelectCategory(cat: string) {
    setSelectedCategory(cat);
    if (cat === 'todos') {
      searchParams.delete('categoria');
    } else {
      searchParams.set('categoria', cat);
    }
    setSearchParams(searchParams);
  }

  const filtered = products
    .filter((product) => {
      const matchesCategory =
        selectedCategory === 'todos' || product.category === selectedCategory;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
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
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar peça (ex: Ryzen, RTX, AM5...)"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-500 sm:w-64"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500"
          >
            <option value="default">Ordenar: Padrão</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="rating">Melhor avaliado</option>
          </select>
        </div>
      </div>

      {/* Abas de categoria */}
      <div className="mb-5 flex flex-wrap gap-2">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat;
          const label = cat === 'todos' ? 'Todos' : cat.replace(/-/g, ' ');
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
                isActive
                  ? 'bg-cyan-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-500/60 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
          Nenhum produto encontrado para "{searchQuery}".
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
