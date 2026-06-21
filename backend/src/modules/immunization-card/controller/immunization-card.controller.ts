import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import { getImmunizationCardData } from "../services/immunization-card.service.js";
import { generateImmunizationCardPdf } from "../services/pdf-generator.service.js";
import { assertCanAccessChild } from "../../../shared/utils/access.js";

export async function getImmunizationCardController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const childId = req.params.childId as string;
    await assertCanAccessChild(req.user!, childId);
    const data = await getImmunizationCardData(childId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function downloadImmunizationCardController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const childId = req.params.childId as string;
    await assertCanAccessChild(req.user!, childId);
    const data = await getImmunizationCardData(childId);
    const doc = generateImmunizationCardPdf(data);

    const childName = `${data.child.first_name}_${data.child.last_name ?? "Unknown"}`.replace(/\s+/g, "_");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="immunization_card_${childName}.pdf"`);

    doc.pipe(res);
  } catch (err) {
    return next(err);
  }
}
