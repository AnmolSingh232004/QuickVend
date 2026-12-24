import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { apiError, formatDate, formatPrice } from '../utils';
import { useToast } from '../utils/toast';

const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);
  const [pendingStatus, setPendingStatus] = useState(null);

  useEffect(() => {
    let active = true;
    API.get('/admin/orders')
      .then((res) => {
        if (!active) return;
        setOrders(res.data);
        setError('');
      })
      .catch((err) => {
        if (active) setError(apiError(err, 'Failed to load orders'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const retry = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/admin/orders');
      setOrders(res.data);
    } catch (err) {
      setError(apiError(err, 'Failed to load orders'));
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (order, status) => {
    if (status === order.status || updatingId) return;
    setUpdatingId(order.id);
    setPendingStatus(status);
    try {
      const res = await API.put(`/admin/orders/${order.id}/status`, { status });
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data : o)));
      toast.success(`${order.orderNumber} marked as ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(apiError(err, 'Failed to update order status'));
    } finally {
      setUpdatingId(null);
      setPendingStatus(null);
    }
  };

  const counts = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {});

  const visibleOrders =
    statusFilter === 'ALL' ? orders : orders.filter((order) => order.status === statusFilter);

  const header = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Orders</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Review customer orders and keep fulfilment statuses up to date.
        </p>
      </div>
      {orders.length > 0 && (
        <div>
          <label htmlFor="order-status-filter" className="sr-only">Filter by status</label>
          <select
            id="order-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="input w-auto py-2"
          >
            <option value="ALL">All orders ({orders.length})</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0) + status.slice(1).toLowerCase()} ({counts[status] || 0})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div>
        {header}
        <div className="space-y-4">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="card h-44 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error && orders.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon="alert"
          title="Couldn't load orders"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={retry}>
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
          icon="truck"
          title="No orders yet"
          message="Customer orders will appear here as soon as they are placed."
          action={
            <Link to="/admin/products" className="btn btn-secondary">
              <Icon name="package" size={17} /> Manage products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      {header}

      {visibleOrders.length === 0 ? (
        <EmptyState
          icon="filter"
          title={`No ${statusFilter.toLowerCase()} orders`}
          message="Try a different status filter to see more orders."
          action={
            <button type="button" className="btn btn-secondary" onClick={() => setStatusFilter('ALL')}>
              Show all orders
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const itemCount = order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
            const updating = updatingId === order.id;
            return (
              <article key={order.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(order.createdAt)} · {itemCount} {itemCount === 1 ? 'item' : 'items'} ·{' '}
                      {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor={`status-${order.id}`} className="sr-only">
                      Update status for {order.orderNumber}
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={updating ? pendingStatus ?? order.status : order.status}
                      onChange={(event) => updateStatus(order, event.target.value)}
                      disabled={updatingId !== null || order.status === 'CANCELLED'}
                      title={order.status === 'CANCELLED' ? 'Cancelled orders cannot be reopened' : undefined}
                      className="input w-auto py-2 text-xs font-medium disabled:opacity-60"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0) + status.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                    {updating && <Icon name="loader" size={16} className="animate-spin text-indigo-600" />}
                  </div>
                </div>

                <ul className="divide-y divide-slate-100 px-5 dark:divide-slate-800">
                  {order.items.map((item, index) => (
                    <li key={item.productId ?? index} className="flex items-center justify-between gap-3 py-3 text-sm">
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

                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/30">
                  <p className="flex max-w-md items-start gap-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    <Icon name="truck" size={14} className="mt-0.5 shrink-0" />
                    <span>
                      Shipping to: <span className="text-slate-700 dark:text-slate-300">{order.shippingAddress}</span>
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {Number(order.discountAmount) > 0 && (
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        Discount -{formatPrice(order.discountAmount)}
                        {order.couponCode ? ` (${order.couponCode})` : ''}
                      </span>
                    )}
                    <p className="text-lg font-bold tracking-tight">{formatPrice(order.totalAmount)}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
