export default function CatalogPagination({ count, page, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  return (
    <div className="catalog-pagination">
      <span>
        {count ? (page - 1) * pageSize + 1 : 0}–
        {Math.min(page * pageSize, count)} de {count}
      </span>
      <div>
        <button
          className="button secondary"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Anterior
        </button>
        <span aria-live="polite">
          {page} / {pages}
        </span>
        <button
          className="button secondary"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
