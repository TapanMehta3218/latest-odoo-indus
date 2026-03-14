const {
  getAllAdjustments,
  getAdjustmentById,
  createAdjustment,
  addAdjustmentItem,
  removeAdjustmentItem,
  updateAdjustmentStatus,
  validateAdjustment,
} = require("../services/adjustment.service");

function mapAdjustmentError(error) {
  const message = error.message || "";
  if (message.includes("not found")) {
    return 404;
  }
  if (
    message.includes("Invalid status transition") ||
    message.includes("must be in ready status") ||
    message.includes("no items") ||
    message.includes("draft adjustments") ||
    message.includes("cannot be negative") ||
    message.includes("Item not found")
  ) {
    return 400;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const result = await getAllAdjustments(req.query);
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getOne(req, res) {
  try {
    const adjustment = await getAdjustmentById(Number(req.params.id));
    if (!adjustment) {
      return res.status(404).json({ error: "Adjustment not found" });
    }
    return res.status(200).json(adjustment);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const created = await createAdjustment({ ...req.body, created_by: req.user.userId });
    return res.status(201).json(created);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function addItem(req, res) {
  try {
    const item = await addAdjustmentItem(Number(req.params.id), req.body);
    return res.status(201).json(item);
  } catch (error) {
    const status = mapAdjustmentError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function removeItem(req, res) {
  try {
    await removeAdjustmentItem(Number(req.params.id), Number(req.params.itemId));
    return res.status(200).json({ message: "Item removed" });
  } catch (error) {
    const status = mapAdjustmentError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function updateStatus(req, res) {
  try {
    const updated = await updateAdjustmentStatus(Number(req.params.id), req.body.status);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapAdjustmentError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function validate(req, res) {
  try {
    const updated = await validateAdjustment(Number(req.params.id), req.user.userId);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapAdjustmentError(error);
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
