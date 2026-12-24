import Icon from './Icons';

export default function RatingStars({ rating = 0, size = 14, showValue = false, count = null }) {
  const numeric = Number(rating) || 0;
  const rounded = Math.round(numeric);

  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Rated ${numeric.toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          size={size}
          className={star <= rounded ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}
        />
      ))}
      {showValue && (
        <span className="ml-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          {numeric.toFixed(1)}
          {count != null && <span className="font-normal text-slate-400"> ({count})</span>}
        </span>
      )}
    </span>
  );
}
