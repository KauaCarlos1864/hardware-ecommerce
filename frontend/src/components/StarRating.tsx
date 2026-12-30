interface StarRatingProps {
  rating: number;
  sizeClass?: string;
}

export function StarRating({ rating, sizeClass = 'text-xs' }: StarRatingProps) {
  const safeRating = Math.max(0, Math.min(5, rating));

  const px =
    sizeClass === 'text-xs'
      ? 14
      : sizeClass === 'text-sm'
        ? 16
        : sizeClass === 'text-base'
          ? 20
          : sizeClass === 'text-lg'
            ? 24
            : 14;

  return (
    <span
      className="inline-flex items-center gap-0.5 align-middle"
      aria-label={`${safeRating.toFixed(1)} de 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, safeRating - (star - 1)));
        const fillPercent = Math.round(fill * 100);

        return (
          <span
            key={star}
            style={{
              position: 'relative',
              display: 'inline-block',
              width: px,
              height: px,
              flexShrink: 0,
            }}
          >
            {/* Estrela cinzenta de fundo */}
            <svg
              width={px}
              height={px}
              viewBox="0 0 24 24"
              fill="#475569"
              style={{ display: 'block' }}
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>

            {/* Estrela amarela recortada exatamente pela percentagem */}
            {fillPercent > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  height: px,
                  width: `${fillPercent}%`,
                  overflow: 'hidden',
                }}
              >
                <svg
                  width={px}
                  height={px}
                  viewBox="0 0 24 24"
                  fill="#fbbf24"
                  style={{ display: 'block' }}
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
