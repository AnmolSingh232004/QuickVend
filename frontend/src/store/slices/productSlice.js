import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';
import { apiError } from '../../utils';

export const fetchProducts = createAsyncThunk('products/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const res = await API.get('/products', { params });
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Failed to fetch products'));
  }
});

export const fetchProductById = createAsyncThunk('products/fetchById', async (id, { rejectWithValue }) => {
  try {
    const res = await API.get(`/products/${id}`);
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Failed to fetch product'));
  }
});

export const fetchCategories = createAsyncThunk('products/fetchCategories', async (_, { rejectWithValue }) => {
  try {
    const res = await API.get('/categories');
    return res.data;
  } catch (err) {
    return rejectWithValue(apiError(err, 'Failed to fetch categories'));
  }
});

const initialState = {
  products: [],
  selectedProduct: null,
  categories: [],
  loading: false,
  loaded: false,
  error: null,
  detailLoading: false,
  detailError: null,
  detailProductId: null,
  activeRequestId: null,
  activeDetailRequestId: null,
  totalPages: 0,
  currentPage: 0,
  totalElements: 0,
};

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.activeRequestId = action.meta.requestId;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.loaded = true;
        state.error = null;
        if (Array.isArray(action.payload)) {
          state.products = action.payload;
          state.totalPages = 0;
          state.currentPage = 0;
          state.totalElements = action.payload.length;
        } else {
          state.products = action.payload.content || [];
          state.totalPages = action.payload.totalPages || 0;
          state.currentPage = action.payload.page || 0;
          state.totalElements = action.payload.totalElements || 0;
        }
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (state.activeRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.loaded = true;
        state.error = action.payload;
        state.products = [];
        state.totalPages = 0;
        state.currentPage = 0;
        state.totalElements = 0;
      })
      .addCase(fetchProductById.pending, (state, action) => {
        state.detailLoading = true;
        state.detailError = null;
        state.detailProductId = action.meta.arg;
        state.activeDetailRequestId = action.meta.requestId;
        state.selectedProduct = null;
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        if (state.activeDetailRequestId !== action.meta.requestId) return;
        state.detailLoading = false;
        state.detailError = null;
        state.selectedProduct = action.payload;
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        if (state.activeDetailRequestId !== action.meta.requestId) return;
        state.detailLoading = false;
        state.detailError = action.payload;
        state.selectedProduct = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      });
  },
});

export default productSlice.reducer;
