import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  checkoutCOD,
  createRazorpayOrder,
  verifyPayment,
  clearCurrentOrder,
} from '../store/slices/orderSlice';
import { resetCart, fetchCart } from '../store/slices/cartSlice';
import API from '../api/axios';
import EmptyState from '../components/EmptyState';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { PageLoader } from '../components/Spinner';
import Icon from '../components/Icons';
import { apiError, formatPrice } from '../utils';
import { useToast } from '../utils/toast';

const PAYMENT_METHODS = [
  {
    value: 'RAZORPAY',
    icon: 'creditCard',
    title: 'Pay online with Razorpay',
    text: 'UPI, credit cards, debit cards and netbanking',
    badge: 'Recommended',
  },
  {
    value: 'COD',
    icon: 'banknote',
    title: 'Cash on Delivery',
    text: 'Pay in cash when your order arrives',
  },
];

function getSavedAddress() {
  try {
    return localStorage.getItem('lastAddress') || '';
  } catch {
    return '';
  }
}

function saveAddress(address) {
  try {
    localStorage.setItem('lastAddress', address);
  } catch {
    /* ignore storage errors */
  }
}

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      script.remove();
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { items, loaded: cartLoaded, loading: cartLoading, error: cartError } = useSelector((s) => s.cart);
  const { user } = useSelector((s) => s.auth);
  const { currentOrder, placing, razorpayLoading } = useSelector((s) => s.orders);

  const [address, setAddress] = useState(getSavedAddress);
  const [method, setMethod] = useState('RAZORPAY');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [gatewayError, setGatewayError] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [openingPayment, setOpeningPayment] = useState(false);

  useEffect(() => {
    dispatch(clearCurrentOrder());
    return () => {
      dispatch(clearCurrentOrder());
    };
  }, [dispatch]);

  const hasItems = items.length > 0;

  useEffect(() => {
    if (!currentOrder && cartLoaded && !cartLoading && !cartError && !hasItems) {
      navigate('/cart', { replace: true });
    }
  }, [currentOrder, cartLoaded, cartLoading, cartError, hasItems, navigate]);

  const subtotal = items.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0);
  const subtotalPaise = Math.round(subtotal * 100);
  const discountPaise = appliedCoupon
    ? Math.floor((subtotalPaise * (Number(appliedCoupon.discountPercent) || 0) + 50) / 100)
    : 0;
  const discount = discountPaise / 100;
  const total = Math.max(0, (subtotalPaise - discountPaise) / 100);
  const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const busy = placing || razorpayLoading || openingPayment || couponLoading;

  const handleApplyCoupon = async (event) => {
    event.preventDefault();
    if (busy) return;
    const code = couponInput.trim().toUpperCase();
    setCouponError('');
    if (!code) {
      setCouponError('Enter a coupon code first.');
      return;
    }
    setCouponLoading(true);
    try {
      const res = await API.post('/coupons/validate', { code });
      setAppliedCoupon(res.data);
      setCouponInput('');
      toast.success(`Coupon ${res.data.code} applied — ${res.data.discountPercent}% off`);
    } catch (err) {
      setCouponError(apiError(err, 'Invalid coupon code'));
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
    toast.info('Coupon removed');
  };

  const handleSwitchToCod = () => {
    setMethod('COD');
    setGatewayError('');
    setFormError('');
  };

  const failGateway = (message) => {
    setOpeningPayment(false);
    setGatewayError(message);
    toast.error(message);
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    if (busy) return;
    setFormError('');
    setGatewayError('');
    setVerifyError('');

    const trimmedAddress = address.trim();
    if (!trimmedAddress) {
      setFormError('Please enter your shipping address.');
      return;
    }

    if (method === 'COD') {
      const res = await dispatch(
        checkoutCOD({ shippingAddress: trimmedAddress, couponCode: appliedCoupon?.code })
      );
      if (res.meta.requestStatus === 'fulfilled') {
        saveAddress(trimmedAddress);
        dispatch(resetCart());
        toast.success('Order placed successfully');
      } else {
        const message = res.payload || 'Could not place order';
        setFormError(message);
        toast.error(message);
      }
      return;
    }

    setOpeningPayment(true);
    const rzpRes = await dispatch(createRazorpayOrder(appliedCoupon?.code));
    if (rzpRes.meta.requestStatus === 'rejected') {
      failGateway(rzpRes.payload || 'Payment gateway unavailable. Please try again.');
      return;
    }

    const loaded = await loadRazorpay();
    if (!loaded) {
      failGateway('Could not load the Razorpay checkout. Check your connection and try again.');
      return;
    }

    const { razorpayOrderId, amount, currency, keyId } = rzpRes.payload;
    let paymentSucceeded = false;

    try {
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: 'QuickVend',
        description: `Order of ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
        order_id: razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          paymentSucceeded = true;
          const verifyRes = await dispatch(
            verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              shippingAddress: trimmedAddress,
              couponCode: appliedCoupon?.code,
            })
          );
          setOpeningPayment(false);
          if (verifyRes.meta.requestStatus === 'fulfilled') {
            saveAddress(trimmedAddress);
            dispatch(resetCart());
            toast.success('Payment successful — order placed');
          } else {
            const message = verifyRes.payload || 'Payment verification failed';
            setVerifyError(
              `Your payment was received, but we couldn't confirm the order automatically. Please check "My orders" before retrying, or contact support with payment ID ${response.razorpay_payment_id}. (${message})`
            );
            toast.error(message);
          }
        },
        modal: {
          ondismiss: () => {
            setOpeningPayment(false);
            if (!paymentSucceeded) {
              toast.info('Payment cancelled — your cart is saved');
            }
          },
        },
      });

      rzp.on('payment.failed', (response) => {
        const message = response?.error?.description || 'Payment failed. Please try again.';
        setVerifyError('');
        setGatewayError(message);
        toast.error(message);
      });

      rzp.open();
    } catch {
      failGateway('Could not open the Razorpay checkout. Please try again or use Cash on Delivery.');
    }
  };

  if (currentOrder) {
    const firstName = user?.name ? user.name.split(' ')[0] : '';
    return (
      <div className="mx-auto max-w-lg">
        <div className="card p-6 text-center sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Icon name="checkCircle" size={34} />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Order placed!</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Thanks{firstName ? `, ${firstName}` : ''}! Your order has been received.
          </p>

          <dl className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 text-left text-sm dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">Order number</dt>
              <dd className="font-mono font-semibold">{currentOrder.orderNumber}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">Payment</dt>
              <dd className="font-medium">
                {currentOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">Status</dt>
              <dd><OrderStatusBadge status={currentOrder.status} /></dd>
            </div>
            {Number(currentOrder.discountAmount) > 0 && (
              <div className="flex items-center justify-between gap-3 text-emerald-600 dark:text-emerald-400">
                <dt>
                  Discount{currentOrder.couponCode ? ` (${currentOrder.couponCode})` : ''}
                </dt>
                <dd className="font-medium">-{formatPrice(currentOrder.discountAmount)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
              <dt className="font-semibold">Total</dt>
              <dd className="text-lg font-bold tracking-tight">{formatPrice(currentOrder.totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/orders')}>
              View my orders <Icon name="arrowRight" size={17} />
            </button>
            <Link to="/products" className="btn btn-secondary">Continue shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hasItems) {
    if (cartError && cartLoaded) {
      return (
        <div>
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              Almost there
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
          </div>
          <EmptyState
            icon="alert"
            title="Couldn't load your cart"
            message={cartError}
            action={(
              <button type="button" className="btn btn-primary" onClick={() => dispatch(fetchCart())}>
                <Icon name="refresh" size={17} /> Try again
              </button>
            )}
          />
        </div>
      );
    }
    return <PageLoader />;
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          Almost there
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Confirm your shipping address and choose how you&apos;d like to pay.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <form onSubmit={handlePlaceOrder} noValidate className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Icon name="truck" size={17} />
              </span>
              <h2 className="text-lg font-bold">Shipping address</h2>
            </div>
            <label htmlFor="shipping-address" className="label mt-4">Full delivery address</label>
            <textarea
              id="shipping-address"
              required
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              rows={3}
              disabled={busy}
              placeholder="House / flat no., street, city, state, PIN code"
              aria-describedby="address-help"
              className="input resize-y"
            />
            <p id="address-help" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Include your name and complete address so the courier can reach you.
            </p>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Icon name="creditCard" size={17} />
              </span>
              <h2 className="text-lg font-bold">Payment method</h2>
            </div>
            <div className="mt-4 grid gap-3" role="radiogroup" aria-label="Payment method">
              {PAYMENT_METHODS.map((option) => {
                const selected = method === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 rounded-xl border p-4 transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-950/40'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                    } ${busy ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={option.value}
                      checked={selected}
                      onChange={() => setMethod(option.value)}
                      disabled={busy}
                      className="mt-0.5 h-4 w-4 accent-indigo-600"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        <Icon name={option.icon} size={17} className="text-indigo-600 dark:text-indigo-400" />
                        {option.title}
                        {option.badge && (
                          <span className="badge bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
                            {option.badge}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                        {option.text}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {(formError || gatewayError || verifyError) && (
            <div className="space-y-3">
              {formError && (
                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                  <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {gatewayError && (
                <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <p className="flex items-start gap-2.5">
                    <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
                    <span>{gatewayError}</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleSwitchToCod}
                    disabled={busy}
                    className="btn btn-secondary mt-3 h-9 py-0 text-xs"
                  >
                    <Icon name="banknote" size={15} /> Switch to Cash on Delivery
                  </button>
                </div>
              )}
              {verifyError && (
                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                  <Icon name="alert" size={17} className="mt-0.5 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}
            </div>
          )}

          <div className="card p-4 sm:p-5">
            <button type="submit" disabled={busy} className="btn btn-primary h-12 w-full text-base">
              {busy ? (
                <>
                  <Icon name="loader" size={18} className="animate-spin" />
                  {razorpayLoading && !openingPayment ? 'Verifying payment…' : placing ? 'Placing order…' : 'Please wait…'}
                </>
              ) : method === 'COD' ? (
                <>
                  <Icon name="banknote" size={18} /> Place order · {formatPrice(total)}
                </>
              ) : (
                <>
                  <Icon name="lock" size={17} /> Pay {formatPrice(total)} securely
                </>
              )}
            </button>
            <p className="mt-2.5 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {method === 'COD'
                ? 'Pay in cash when your order is delivered. Stock is reserved as soon as you place the order.'
                : 'Payments are processed securely by Razorpay. Your card details never touch our servers.'}
            </p>
          </div>
        </form>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Order summary</h2>
              <span className="badge bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 text-slate-600 dark:text-slate-300">
                    <span className="line-clamp-1 font-medium text-slate-900 dark:text-slate-100">
                      {item.productName}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Qty {item.quantity} × {formatPrice(item.productPrice)}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium">{formatPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
                  <span className="flex min-w-0 items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                    <Icon name="ticket" size={16} className="shrink-0" />
                    <span className="truncate">
                      {appliedCoupon.code} · {appliedCoupon.discountPercent}% off
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    disabled={busy}
                    className="shrink-0 text-xs font-semibold text-emerald-700 underline-offset-2 hover:underline disabled:opacity-50 dark:text-emerald-300"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <label htmlFor="coupon-code" className="sr-only">Coupon code</label>
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(event) => {
                      setCouponInput(event.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Coupon code"
                    disabled={busy}
                    autoComplete="off"
                    className="input"
                  />
                  <button type="submit" disabled={busy} className="btn btn-secondary shrink-0 px-4">
                    {couponLoading ? <Icon name="loader" size={16} className="animate-spin" /> : 'Apply'}
                  </button>
                </form>
              )}
              {couponError && (
                <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {couponError}
                </p>
              )}
            </div>

            <dl className="mt-4 space-y-3 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Subtotal</dt>
                <dd className="font-medium">{formatPrice(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <dt>Discount</dt>
                  <dd className="font-medium">-{formatPrice(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Delivery</dt>
                <dd className="font-medium text-emerald-600 dark:text-emerald-400">Free</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <dt className="font-semibold">Total</dt>
                <dd className="text-xl font-bold tracking-tight">{formatPrice(total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
