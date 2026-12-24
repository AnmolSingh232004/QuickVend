import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';
import { apiError } from '../../utils';

export const fetchOrders = createAsyncThunk('orders/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const res = await API.get('/orders');
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Failed to fetch orders'));
  }
});

export const checkoutCOD = createAsyncThunk('orders/checkoutCOD', async ({ shippingAddress, couponCode }, { rejectWithValue }) => {
  try {
    const res = await API.post('/orders/cod', { shippingAddress, couponCode });
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Could not place order'));
  }
});

export const createRazorpayOrder = createAsyncThunk('orders/createRazorpayOrder', async (couponCode, { rejectWithValue }) => {
  try {
    const res = await API.post('/orders/create-razorpay-order', couponCode ? { couponCode } : {});
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Payment gateway unavailable'));
  }
});

export const verifyPayment = createAsyncThunk('orders/verifyPayment', async (data, { rejectWithValue }) => {
  try {
    const res = await API.post('/orders/verify-payment', data);
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Payment verification failed'));
  }
});

export const cancelOrder = createAsyncThunk('orders/cancel', async (orderId, { rejectWithValue }) => {
  try {
    const res = await API.post(`/orders/${orderId}/cancel`);
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Failed to cancel order'));
  }
});

const initialState = {
  orders: [],
  loaded: false,
  currentOrder: null,
  loading: false,
  placing: false,
  razorpayLoading: false,
  error: null,
};

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearCurrentOrder(state) {
      state.currentOrder = null;
    },
    resetOrders(state) {
      state.orders = [];
      state.loaded = false;
      state.currentOrder = null;
      state.loading = false;
      state.placing = false;
      state.razorpayLoading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.error = null;
        state.orders = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.error = action.payload;
      })
      .addCase(checkoutCOD.pending, (state) => {
        state.placing = true;
      })
      .addCase(checkoutCOD.fulfilled, (state, action) => {
        state.placing = false;
        state.currentOrder = action.payload;
      })
      .addCase(checkoutCOD.rejected, (state) => {
        state.placing = false;
      })
      .addCase(createRazorpayOrder.pending, (state) => {
        state.razorpayLoading = true;
      })
      .addCase(createRazorpayOrder.fulfilled, (state) => {
        state.razorpayLoading = false;
      })
      .addCase(createRazorpayOrder.rejected, (state) => {
        state.razorpayLoading = false;
      })
      .addCase(verifyPayment.pending, (state) => {
        state.razorpayLoading = true;
      })
      .addCase(verifyPayment.fulfilled, (state, action) => {
        state.razorpayLoading = false;
        state.currentOrder = action.payload;
      })
      .addCase(verifyPayment.rejected, (state) => {
        state.razorpayLoading = false;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        const idx = state.orders.findIndex((order) => order.id === action.payload.id);
        if (idx >= 0) state.orders[idx] = action.payload;
      });
  },
});

export const { clearCurrentOrder, resetOrders } = orderSlice.actions;
export default orderSlice.reducer;
