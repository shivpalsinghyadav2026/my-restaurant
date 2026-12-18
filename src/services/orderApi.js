import api from './api';

const requestData = async (request) => {
  const { data } = await request;
  if (!data?.success) {
    throw new Error(data?.message || 'The server returned an invalid response.');
  }
  return data;
};

export const listOrders = (params = {}) => requestData(api.get('/orders', { params }));
export const listOrderTransactions = (params = {}) => requestData(api.get('/orders/transactions', { params }));
export const getOrder = (orderId) => requestData(api.get(`/orders/${orderId}`));
export const createOrder = (payload) => requestData(api.post('/orders', payload));
export const updateOrder = (orderId, payload) => requestData(api.patch(`/orders/${orderId}`, payload));
export const confirmOrder = (orderId) => requestData(api.post(`/orders/${orderId}/confirm`));
export const updateOrderStatus = (orderId, payload) => requestData(api.patch(`/orders/${orderId}/status`, payload));
export const requestOrderBill = (orderId) => requestData(api.post(`/orders/${orderId}/bill-request`));
export const updateOrderItemStatus = (orderId, itemId, payload) => requestData(api.patch(`/orders/${orderId}/items/${itemId}/status`, payload));
export const getOrderHistory = (orderId, params = {}) => requestData(api.get(`/orders/${orderId}/history`, { params }));
export const getTaxSettings = () => requestData(api.get('/orders/settings/tax'));
export const updateTaxSettings = (taxRate) => requestData(api.patch('/orders/settings/tax', { taxRate }));
export const getDiscountManagers = () => requestData(api.get('/orders/discount-permissions'));
export const setManagerDiscountPermission = (managerId, canApplyDiscount) => (
  requestData(api.patch(`/orders/discount-permissions/${managerId}`, { canApplyDiscount }))
);

export const recordPayment = (orderId, payload, idempotencyKey) => (
  requestData(api.post(`/orders/${orderId}/payments`, payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  }))
);

export const recordRefund = (orderId, payload, idempotencyKey) => (
  requestData(api.post(`/orders/${orderId}/refunds`, payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  }))
);

export const listKitchenTickets = (params = {}) => requestData(api.get('/kots', { params }));
export const getKitchenTicket = (ticketId) => requestData(api.get(`/kots/${ticketId}`));
export const updateKitchenTicketStatus = (ticketId, payload) => (
  requestData(api.patch(`/kots/${ticketId}/status`, payload))
);
export const updateKitchenTicketItemStatus = (ticketId, itemId, payload) => (
  requestData(api.patch(`/kots/${ticketId}/items/${itemId}/status`, payload))
);
export const reissueKitchenTicket = (ticketId, reason = '') => (
  requestData(api.post(`/kots/${ticketId}/reissue`, { reason }))
);
