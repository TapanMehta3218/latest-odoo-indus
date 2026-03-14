module.exports = {
  stockKey: (product_id, location_id) => `stock:${product_id}:${location_id}`,
  dashboardKpisKey: () => "dashboard:kpis",
  lowStockKey: () => "dashboard:low_stock",
  productKey: (product_id) => `product:${product_id}`,
  otpKey: (user_id) => `otp:${user_id}`,
};