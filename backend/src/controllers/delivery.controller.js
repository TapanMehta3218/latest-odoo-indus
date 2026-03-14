const {
  getAllDeliveries,
  getDeliveryById,
  createDelivery,
  addDeliveryItem,
  removeDeliveryItem,
  updateDeliveryStatus,
  validateDelivery,
  reserveStock,
  releaseReservation,
} = require("../services/delivery.service");

function mapDeliveryError(error) {
  const message = error.message || "";
  if (message.includes("not found")) {
    return 404;
  }
  if (message === "Insufficient stock") {
    return 422;
  }
  if (
    message.includes("Invalid status transition") ||
    message.includes("must be in ready status") ||
    message.includes("no items") ||
    message.includes("draft deliveries")
  ) {
    return 400;
  }
  if (message.includes("Quantity must be greater than 0") || message.includes("Item not found")) {
    return 400;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const result = await getAllDeliveries(req.query);
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getOne(req, res) {
  try {
    const delivery = await getDeliveryById(Number(req.params.id));
    if (!delivery) {
      return res.status(404).json({ error: "Delivery not found" });
    }
    return res.status(200).json(delivery);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const created = await createDelivery({ ...req.body, created_by: req.user.userId });
    return res.status(201).json(created);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function addItem(req, res) {
  try {
    const item = await addDeliveryItem(Number(req.params.id), req.body);
    return res.status(201).json(item);
  } catch (error) {
    const status = mapDeliveryError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function removeItem(req, res) {
  try {
    await removeDeliveryItem(Number(req.params.id), Number(req.params.itemId));
    return res.status(200).json({ message: "Item removed" });
  } catch (error) {
    const status = mapDeliveryError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function updateStatus(req, res) {
  try {
    const updated = await updateDeliveryStatus(Number(req.params.id), req.body.status);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapDeliveryError(error);
    if (status === 500) {
      return res.status(500).json({ error: "Internal server error" });
    }
    return res.status(status).json({ error: error.message });
  }
}

async function validate(req, res) {
  try {
    const updated = await validateDelivery(Number(req.params.id), req.user.userId);
    return res.status(200).json(updated);
  } catch (error) {
    const status = mapDeliveryError(error);
    if (status === 422) {
      return res.status(422).json({
        message: error.message,
        product_id: error.product_id,
        location_id: error.location_id,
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

async function reserve(req, res) {
  try {
    const reservation = await reserveStock(Number(req.params.id), req.body);
    return res.status(201).json(reservation);
  } catch (error) {
    const status = mapDeliveryError(error);
    if (status === 422) {
      return res.status(422).json({
        message: error.message,
        product_id: error.product_id,
        location_id: error.location_id,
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

async function release(req, res) {
  try {
    await releaseReservation(Number(req.params.id));
    return res.status(200).json({ message: "Reservation released" });
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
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
  reserve,
  release,
};
