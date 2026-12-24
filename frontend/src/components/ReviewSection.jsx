import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import API from '../api/axios';
import { apiError, formatDate, getInitials } from '../utils';
import { useToast } from '../utils/toast';
import Icon from './Icons';
import RatingStars from './RatingStars';

export default function ReviewSection({ productId }) {
  const { token } = useSelector((s) => s.auth);
  const location = useLocation();
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let active = true;
    API.get(`/products/${productId}/reviews`)
      .then((res) => {
        if (!active) return;
        setReviews(res.data || []);
        setLoadError('');
      })
      .catch((err) => {
        if (active) setLoadError(apiError(err, 'Failed to load reviews'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!token || submitting) return;
    setSubmitting(true);
    setFormError('');
    try {
      await API.post(`/products/${productId}/reviews`, { rating, comment: comment.trim() || null });
      toast.success('Review submitted');
      setComment('');
      setRating(5);
      reload();
    } catch (err) {
      const message = apiError(err, 'Failed to submit review');
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="mt-12 scroll-mt-24 border-t border-slate-200 pt-10 dark:border-slate-800">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">Feedback</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">Customer reviews</h2>
        </div>
        {!loading && !loadError && (
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        {token ? (
          <form onSubmit={handleSubmit} className="card h-fit p-5">
            <h3 className="font-semibold">Write a review</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Share your experience with other shoppers.
            </p>
            {formError && (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {formError}
              </p>
            )}
            <div className="mt-4">
              <span id="rating-label" className="label">Your rating</span>
              <div className="flex items-center gap-1" role="group" aria-labelledby="rating-label">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    aria-label={`${value} star${value === 1 ? '' : 's'}`}
                    aria-pressed={rating === value}
                    className="rounded-md p-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <Icon
                      name="star"
                      size={24}
                      className={value <= rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">{rating} / 5</span>
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="review-comment" className="label">Your review</label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="What did you like or dislike?"
                rows={4}
                className="input resize-none"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn btn-primary mt-4 w-full">
              {submitting ? (
                <>
                  <Icon name="loader" size={17} className="animate-spin" /> Submitting…
                </>
              ) : (
                'Submit review'
              )}
            </button>
          </form>
        ) : (
          <div className="card flex h-fit flex-col items-center p-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-300">
              <Icon name="star" size={24} />
            </span>
            <h3 className="mt-3 font-semibold">Bought this product?</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Sign in to leave a rating and tell others what you think.
            </p>
            <Link to="/login" state={{ from: location }} className="btn btn-primary mt-4 w-full">
              Sign in to review
            </Link>
          </div>
        )}

        <div>
          {loading ? (
            <div className="space-y-3" aria-label="Loading reviews" role="status">
              {[1, 2].map((item) => (
                <div key={item} className="card animate-pulse p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="mt-4 h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="card flex flex-col items-center px-5 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                <Icon name="alert" size={21} />
              </span>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
              <button type="button" className="btn btn-secondary mt-4" onClick={reload}>
                <Icon name="refresh" size={16} /> Retry
              </button>
            </div>
          ) : reviews.length === 0 ? (
            <div className="card flex flex-col items-center px-5 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Icon name="star" size={21} />
              </span>
              <h3 className="mt-3 font-semibold">No reviews yet</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {token ? 'Be the first to share your thoughts about this product.' : 'Sign in to be the first to review this product.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <article key={review.id} className="card p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {getInitials(review.userName)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{review.userName}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(review.createdAt)}</p>
                      </div>
                    </div>
                    <RatingStars rating={review.rating} size={14} />
                  </div>
                  {review.comment && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {review.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
