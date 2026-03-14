const {
  getAllReceipts,
  getReceiptById,
  createReceipt,
  addReceiptItem,
  removeReceiptItem,
  updateReceiptStatus,
  validateReceipt,
} = require("../services/receipt.service");

function mapReceiptError(error) {
  const message = error.message || "";
  if (message.includes("not found")) {
    return 404;
  }
  if (
    message.includes("Invalid status transition") ||
    message.includes("must be in ready status") ||
    message.includes("no items") ||
    message.includes("draft receipts") ||
    message.includes("Quantity must be greater than 0") ||
    message.includes("Item not found")
  ) {
    return 400;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const result = await getAllReceipts(req.query);
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getOne(req, res) {
  try {
    const receipt = await getReceiptById(Number(req.params.id));
    if (!receipt) {
      return res.status(404).json({ error: "Receipt not found" });
    }
    return res.status(200).json(receipt);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const created = await createReceipt({ ...req.body, created_by: req.user.userId });
    return res.status(201).json(created);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function addItem(req, res) {
  try {
    const item = await addReceiptItem(Number(req.params.id), req.body);
    return res.status(201).json(item);
  } catch (error) {
    const status = mapReceiptError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function removeItem(req, res) {
  try {
    await removeReceiptItem(Number(req.params.id), Number(req.params.itemId));
    return res.status(200).json({ message: "Item removed" });
  } catch (error) {
    const status = mapReceiptError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function updateStatus(req, res) {
  try {
    const updated = await updateReceiptStatus(Number(req.params.id), req.body.status);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapReceiptError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function validate(req, res) {
  try {
    const updated = await validateReceipt(Number(req.params.id), req.user.userId);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapReceiptError(error);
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
  addItem,
  removeItem,
  updateStatus,
  validate,
};
