const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../services/product.service");

function mapErrorToStatus(message) {
  if (message === "SKU already exists") {
    return 409;
  }
  if (message.includes("not found")) {
    return 404;
  }
  if (message.includes("used in existing transactions")) {
    return 400;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const { category_id, search, is_active, page, limit } = req.query;
    const result = await getAllProducts({
      category_id,
      search,
      is_active,
      page,
      limit,
    });
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getOne(req, res) {
  try {
    const product = await getProductById(Number(req.params.id));
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    return res.status(200).json(product);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const created = await createProduct(req.body);
    return res.status(201).json(created);
  } catch (error) {
    const status = mapErrorToStatus(error.message || "");
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function update(req, res) {
  try {
    const updated = await updateProduct(Number(req.params.id), req.body);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapErrorToStatus(error.message || "");
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function remove(req, res) {
  try {
    await deleteProduct(Number(req.params.id));
    return res.status(200).json({ message: "Product deleted" });
  } catch (error) {
    const status = mapErrorToStatus(error.message || "");
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

module.exports = {
  getAll,
  getOne,
  create,
  update,
  remove,
};
