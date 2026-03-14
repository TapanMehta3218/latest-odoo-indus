const {
  getAllTransfers,
  getTransferById,
  createTransfer,
  addTransferItem,
  removeTransferItem,
  updateTransferStatus,
  validateTransfer,
} = require("../services/transfer.service");

function mapTransferError(error) {
  const message = error.message || "";
  if (message.includes("not found")) {
    return 404;
  }
  if (message.includes("cannot be the same")) {
    return 400;
  }
  if (message.includes("Insufficient stock at source")) {
    return 422;
  }
  if (
    message.includes("Invalid status transition") ||
    message.includes("must be in ready status") ||
    message.includes("no items") ||
    message.includes("draft transfers") ||
    message.includes("Quantity must be greater than 0") ||
    message.includes("Item not found")
  ) {
    return 400;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const result = await getAllTransfers(req.query);
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getOne(req, res) {
  try {
    const transfer = await getTransferById(Number(req.params.id));
    if (!transfer) {
      return res.status(404).json({ error: "Transfer not found" });
    }
    return res.status(200).json(transfer);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const created = await createTransfer({ ...req.body, created_by: req.user.userId });
    return res.status(201).json(created);
  } catch (error) {
    const status = mapTransferError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function addItem(req, res) {
  try {
    const item = await addTransferItem(Number(req.params.id), req.body);
    return res.status(201).json(item);
  } catch (error) {
    const status = mapTransferError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function removeItem(req, res) {
  try {
    await removeTransferItem(Number(req.params.id), Number(req.params.itemId));
    return res.status(200).json({ message: "Item removed" });
  } catch (error) {
    const status = mapTransferError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function updateStatus(req, res) {
  try {
    const updated = await updateTransferStatus(Number(req.params.id), req.body.status);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapTransferError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function validate(req, res) {
  try {
    const updated = await validateTransfer(Number(req.params.id), req.user.userId);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapTransferError(error);
    if (status === 422) {
      return res.status(422).json({
        message: error.message,
        product_id: error.product_id,
        available: error.available,
        requested: error.requested,
      });
    }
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
