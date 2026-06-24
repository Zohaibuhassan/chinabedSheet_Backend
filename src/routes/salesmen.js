const express = require("express");

const { prisma } = require("../db");
const { asyncHandler } = require("../utils/async");
const { round2 } = require("../utils/money");

const router = express.Router();

const normalizeText = (value) => String(value || "").trim().replace(/\s+/g, " ");
const normalizeUpperName = (value) => normalizeText(value).toUpperCase();

const parseDate = (value) => {
  if (!value) {
    return new Date();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const serializeSalesman = (row) => ({
  id: row.id,
  registrationDate: row.registrationDate,
  name: row.name,
  contactPerson: row.contactPerson,
  invoiceCommission: Boolean(row.invoiceCommission),
  commissionPercent: Number(row.commissionPercent || 0),
  phone: row.phone || "",
  address: row.address || "",
  city: row.city || "",
  country: row.country || "",
  remarks: row.remarks || "",
  active: Boolean(row.active),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const buildSalesmanData = (payload = {}, { partial = false } = {}) => {
  const data = {};

  if (!partial || payload.registrationDate !== undefined) {
    data.registrationDate = parseDate(payload.registrationDate);
  }
  if (!partial || payload.name !== undefined) {
    data.name = normalizeUpperName(payload.name);
  }
  if (!partial || payload.contactPerson !== undefined) {
    data.contactPerson = normalizeText(payload.contactPerson);
  }
  if (!partial || payload.invoiceCommission !== undefined) {
    data.invoiceCommission = Boolean(payload.invoiceCommission);
  }
  if (!partial || payload.commissionPercent !== undefined) {
    data.commissionPercent = round2(payload.commissionPercent || 0);
  }
  if (!partial || payload.phone !== undefined) {
    data.phone = normalizeText(payload.phone) || null;
  }
  if (!partial || payload.address !== undefined) {
    data.address = normalizeText(payload.address) || null;
  }
  if (!partial || payload.city !== undefined) {
    data.city = normalizeText(payload.city) || null;
  }
  if (!partial || payload.country !== undefined) {
    data.country = normalizeText(payload.country) || null;
  }
  if (!partial || payload.remarks !== undefined) {
    data.remarks = normalizeText(payload.remarks) || null;
  }
  if (!partial || payload.active !== undefined) {
    data.active = Boolean(payload.active);
  }

  return data;
};

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const activeOnly = String(req.query.active || "").toLowerCase() === "true";
    const rows = await prisma.salesman.findMany({
      where: activeOnly ? { active: true } : undefined,
      orderBy: [{ active: "desc" }, { name: "asc" }],
    });
    res.json({ data: rows.map(serializeSalesman) });
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const data = buildSalesmanData(payload);
    if (!data.name) {
      return res.status(400).json({ message: "Salesman name is required." });
    }
    if (!data.contactPerson) {
      return res.status(400).json({ message: "Contact person is required." });
    }

    const row = await prisma.salesman.create({ data });
    res.status(201).json({ data: serializeSalesman(row) });
  }),
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.salesman.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: "Salesman not found." });
    }

    const data = buildSalesmanData(req.body || {}, { partial: true });
    if (data.name !== undefined && !data.name) {
      return res.status(400).json({ message: "Salesman name is required." });
    }
    if (data.contactPerson !== undefined && !data.contactPerson) {
      return res.status(400).json({ message: "Contact person is required." });
    }

    const row = await prisma.salesman.update({ where: { id }, data });
    res.json({ data: serializeSalesman(row) });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.salesman.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: "Salesman not found." });
    }

    await prisma.salesman.delete({ where: { id } });
    res.json({ data: { id } });
  }),
);

module.exports = router;
