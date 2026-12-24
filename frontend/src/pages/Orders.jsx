import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchOrders, cancelOrder } from '../store/slices/orderSlice';
import API from '../api/axios';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { TableSkeleton } from '../components/Spinner';
import { apiError, formatDate, formatPrice } from '../utils';
import { useToast } from '../utils/toast';

const STEPS = [
  { key: 'PENDING', label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function OrderTimeline({ status }) {
  const cancelled = status === 'CANCELLED';
  const current = cancelled ? -1 : STEPS.findIndex((step) => step.key === status);

  return (
    <ol className="flex w-full" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = !cancelled && index <= current;
        const active = !cancelled && index === current;
        const last = index === STEPS.length - 1;
        return (
          <li key={step.key} className={`flex flex-col ${last ? 'flex-none' : 'flex-1'}`}>
            <div className="flex items-center">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  done
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                }`}
              >
                {done ? <Icon name="check" size={13} strokeWidth={3} /> : index + 1}
              </span>
              {!last && (
                <span
                  className={`mx-2 h-0.5 flex-1 rounded ${
                    !cancelled && index < current
                      ? 'bg-indigo-600'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              )}
            </div>
            <span
              className={`mt-2 text-[11px] font-medium ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function Orders() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { orders, loading, loaded, error } = useSelector((s) => s.orders);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [invoiceId, setInvoiceId] = useState(null);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    const res = await dispatch(cancelOrder(cancelTarget.id));
    setCancelling(false);
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success('Order cancelled — stock restored');
      setCancelTarget(null);
    } else {
      toast.error(res.payload || 'Could not cancel order');
    }
  };

  const handleDownloadInvoice = async (order) => {
    if (invoiceId) return;
    setInvoiceId(order.id);
    try {
      const res = await API.get(`/orders/${order.id}/invoice`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${order.orderNumber || order.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(apiError(err, 'Failed to download invoice'));
    } finally {
      setInvoiceId(null);
    }
  };

  const header = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
        Account
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">My orders</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Track deliveries, cancel eligible orders and download invoices.
      </p>
    </div>
  );

  if (!loaded && loading) {
    return (
      <div>
        {header}
        <TableSkeleton rows={4} cols={4} />
      </div>
    );
  }

  if (error && orders.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="alert"
          title="Couldn't load your orders"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={() => dispatch(fetchOrders())}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="package"
          title="No orders yet"
          message="When you place your first order, you'll be able to track it here."
          action={
            <Link to="/products" className="btn btn-primary">
              <Icon name="bag" size={17} /> Start shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {header}
      <div className="space-y-4">
        {orders.map((order) => {
          const cancellable = order.status === 'PENDING' || order.status === 'CONFIRMED';
          const itemCount = order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
          return (
            <article key={order.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <div>
                  <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Placed {formatDate(order.createdAt)} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <div className="px-5 py-4">
                <OrderTimeline status={order.status} />
              </div>

              <ul className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {order.items.map((item, idx) => (
                  <li key={item.productId ?? idx} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0">
                      <Link
                        to={`/products/${item.productId}`}
                        className="line-clamp-1 font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {item.productName}
                      </Link>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Qty {item.quantity} × {formatPrice(item.price)}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium">{formatPrice(item.subtotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 bg-slate-50/60 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/30">
                <div className="min-w-0 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  <p className="flex items-start gap-1.5">
                    <Icon name="truck" size={14} className="mt-0.5 shrink-0" />
                    <span>
                      Shipping to: <span className="text-slate-700 dark:text-slate-300">{order.shippingAddress}</span>
                    </span>
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name={order.paymentMethod === 'COD' ? 'banknote' : 'creditCard'} size={14} />
                      {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid online (Razorpay)'}
                    </span>
                    {Number(order.discountAmount) > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        · Discount -{formatPrice(order.discountAmount)}
                        {order.couponCode ? ` (${order.couponCode})` : ''}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end">
                  <p className="text-lg font-bold tracking-tight">{formatPrice(order.totalAmount)}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {cancellable && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(order)}
                        className="btn btn-ghost h-9 px-3 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                      >
                        Cancel order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(order)}
                      disabled={invoiceId !== null}
                      className="btn btn-secondary h-9 px-3 text-xs"
                    >
                      <Icon
                        name={invoiceId === order.id ? 'loader' : 'download'}
                        size={15}
                        className={invoiceId === order.id ? 'animate-spin' : ''}
                      />
                      {invoiceId === order.id ? 'Preparing…' : 'Invoice'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        message={
          cancelTarget
            ? `Order ${cancelTarget.orderNumber} will be cancelled and the items will be returned to stock. This can't be undone.`
            : ''
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => {
          if (!cancelling) setCancelTarget(null);
        }}
      />
    </div>
  );
}
