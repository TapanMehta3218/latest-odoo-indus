const {
  getAllLocations,
  createLocation,
  updateLocation,
} = require("../services/location.service");

function mapErrorToStatus(message) {
  if (message.includes("already exists")) {
    return 409;
  }
  if (message.includes("not found")) {
    return 404;
  }
  return 500;
}

async function getAll(req, res) {
  try {
    const rows = await getAllLocations({ warehouse_id: req.query.warehouse_id });
    return res.status(200).json(rows);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function create(req, res) {
  try {
    const row = await createLocation(req.body);
    return res.status(201).json(row);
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
    const row = await updateLocation(Number(req.params.id), req.body);
    return res.status(200).json(row);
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
  create,
  update,
};
