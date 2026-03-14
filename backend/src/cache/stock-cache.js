const redis = require("../config/redis");
const {
  stockKey,
  dashboardKpisKey,
  lowStockKey,
  productKey,
} = require("./redis-keys");

const STOCK_TTL = 60;
const DASHBOARD_TTL = 120;
const PRODUCT_TTL = 300;

async function getStockCache(product_id, location_id) {
  const key = stockKey(product_id, location_id);
  const cached = await redis.get(key);
  if (cached) {
    return JSON.parse(cached);
  }
  return null;
}

async function setStockCache(product_id, location_id, data) {
  const key = stockKey(product_id, location_id);
  await redis.setex(key, STOCK_TTL, JSON.stringify(data));
}

async function invalidateStockCache(product_id, location_id) {
  await redis.del(stockKey(product_id, location_id));
}

async function getDashboardCache(type) {
  const key = type === "kpis" ? dashboardKpisKey() : lowStockKey();
  const cached = await redis.get(key);
  if (cached) {
    return JSON.parse(cached);
  }
  return null;
}

async function setDashboardCache(type, data) {
  const key = type === "kpis" ? dashboardKpisKey() : lowStockKey();
  const ttl = DASHBOARD_TTL;
  await redis.setex(key, ttl, JSON.stringify(data));
}

async function invalidateDashboardCache() {
  await redis.del(dashboardKpisKey());
  await redis.del(lowStockKey());
}

async function getProductCache(product_id) {
  const cached = await redis.get(productKey(product_id));
  if (cached) {
    return JSON.parse(cached);
  }
  return null;
}

async function setProductCache(product_id, data) {
  await redis.setex(productKey(product_id), PRODUCT_TTL, JSON.stringify(data));
}

async function invalidateProductCache(product_id) {
  await redis.del(productKey(product_id));
}

module.exports = {
  getStockCache,
  setStockCache,
  invalidateStockCache,
  getDashboardCache,
  setDashboardCache,
  invalidateDashboardCache,
  getProductCache,
  setProductCache,
  invalidateProductCache,
};