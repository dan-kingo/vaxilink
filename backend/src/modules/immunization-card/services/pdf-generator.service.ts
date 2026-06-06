import PDFDocument from "pdfkit";
import type { ImmunizationCardData } from "../types/immunization-card.types.js";

export function generateImmunizationCardPdf(data: ImmunizationCardData): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 40, bottom: 40, left: 50, right: 50 },
    info: {
      Title: `Immunization Card - ${data.child.first_name} ${data.child.last_name ?? ""}`,
      Creator: "VaxiLink",
    },
  });

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // Header
  doc.fontSize(22).font("Helvetica-Bold").text("VaxiLink", { align: "center" });
  doc.fontSize(12).font("Helvetica").fillColor("#666")
    .text("Digital Immunization Card", { align: "center" });
  doc.moveDown(0.5);

  doc.moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.margins.left + pageWidth, doc.y)
    .stroke("#ccc");
  doc.moveDown(0.5);

  // Child info
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Child Information");
  doc.moveDown(0.3);

  const childName = `${data.child.first_name} ${data.child.last_name ?? ""}`.trim();
  const sexLabel = data.child.sex === "male" ? "Male" : data.child.sex === "female" ? "Female" : "Other";
  const ageYears = Math.floor(data.child.age_months / 12);
  const ageRemMonths = data.child.age_months % 12;
  const ageStr = ageYears > 0
    ? `${ageYears} year${ageYears > 1 ? "s" : ""} ${ageRemMonths} month${ageRemMonths > 1 ? "s" : ""}`
    : `${data.child.age_months} month${data.child.age_months > 1 ? "s" : ""}`;

  doc.fontSize(10).font("Helvetica").fillColor("#333");
  doc.font("Helvetica-Bold").text("  Name:  ", { continued: true });
  doc.font("Helvetica").fillColor("#555").text(childName);
  doc.font("Helvetica-Bold").fillColor("#333").text("  Sex:  ", { continued: true });
  doc.font("Helvetica").fillColor("#555").text(sexLabel);
  doc.font("Helvetica-Bold").fillColor("#333").text("  Date of Birth:  ", { continued: true });
  doc.font("Helvetica").fillColor("#555").text(data.child.date_of_birth);
  doc.font("Helvetica-Bold").fillColor("#333").text("  Age:  ", { continued: true });
  doc.font("Helvetica").fillColor("#555").text(ageStr);

  doc.moveDown(0.3);

  // Caregiver info
  if (data.caregiver) {
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Caregiver Information");
    doc.moveDown(0.3);
    doc.fontSize(10).font("Helvetica").fillColor("#333")
      .text(`  Name: ${data.caregiver.full_name}`);
    doc.text(`  Phone: ${data.caregiver.phone ?? "N/A"}`);
    doc.moveDown(0.3);
  }

  // Area
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Location");
  doc.moveDown(0.3);
  doc.fontSize(10).font("Helvetica").fillColor("#333")
    .text(`  Region: ${data.area.region}`)
    .text(`  Zone: ${data.area.zone}`)
    .text(`  Woreda: ${data.area.woreda}`)
    .text(`  Kebele: ${data.area.kebele}`);
  doc.moveDown(0.5);

  // Summary
  doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Vaccination Summary");
  doc.moveDown(0.3);
  doc.fontSize(10).font("Helvetica").fillColor("#333")
    .text(`  Doses Given: ${data.summary.total_given}`)
    .text(`  Doses Due: ${data.summary.total_due}`)
    .text(`  Upcoming: ${data.summary.total_upcoming}`)
    .text(`  Completion: ${data.summary.completion_percentage}%`);
  doc.moveDown(0.5);

  // Vaccination records table
  if (data.records.length > 0) {
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Vaccination History");
    doc.moveDown(0.3);

    const tableTop = doc.y;
    const col1 = 50;
    const col2 = 160;
    const col3 = 270;
    const col4 = 370;
    const col5 = 470;

    doc.fontSize(9).font("Helvetica-Bold").fillColor("#fff");
    doc.roundedRect(col1 - 4, tableTop - 4, pageWidth, 18, 3).fill("#333");
    doc.fillColor("#fff");
    doc.text("Vaccine", col1 + 4, tableTop, { width: col2 - col1 - 8 });
    doc.text("Dose", col2 + 4, tableTop, { width: col3 - col2 - 8 });
    doc.text("Date Given", col3 + 4, tableTop, { width: col4 - col3 - 8 });
    doc.text("Facility", col4 + 4, tableTop, { width: col5 - col4 - 8 });
    doc.text("Batch", col5 + 4, tableTop, { width: pageWidth - col5 - 8 });

    doc.moveDown(0.5);
    let rowY = doc.y;
    doc.fontSize(9).font("Helvetica").fillColor("#333");

    for (let i = 0; i < data.records.length; i++) {
      const r = data.records[i]!;

      if (rowY > doc.page.height - 100) {
        doc.addPage();
        rowY = doc.y;
      }

      if (i % 2 === 0) {
        doc.rect(col1 - 4, rowY - 2, pageWidth, 16).fill("#f5f5f5");
      }

      doc.fillColor("#333");
      doc.text(r.vaccine_name, col1 + 4, rowY, { width: col2 - col1 - 8 });
      doc.text(`Dose ${r.dose_number}`, col2 + 4, rowY, { width: col3 - col2 - 8 });
      doc.text(r.administered_on, col3 + 4, rowY, { width: col4 - col3 - 8 });
      doc.text(r.facility_name ?? "-", col4 + 4, rowY, { width: col5 - col4 - 8 });
      doc.text(r.batch_number ?? "-", col5 + 4, rowY, { width: pageWidth - col5 - 8 });

      rowY += 16;
    }

    doc.y = rowY;
    doc.moveDown(0.5);
  }

  // Upcoming doses
  if (data.upcoming.length > 0) {
    doc.fontSize(14).font("Helvetica-Bold").fillColor("#333").text("Upcoming Doses");
    doc.moveDown(0.3);

    const upcomingCol1 = 50;
    const upcomingCol2 = 220;
    const upcomingCol3 = 340;
    const upcomingCol4 = 440;

    doc.fontSize(9).font("Helvetica-Bold").fillColor("#fff");
    doc.roundedRect(upcomingCol1 - 4, doc.y - 4, pageWidth, 18, 3).fill("#333");
    const headerY = doc.y;
    doc.fillColor("#fff");
    doc.text("Vaccine", upcomingCol1 + 4, headerY, { width: upcomingCol2 - upcomingCol1 - 8 });
    doc.text("Dose", upcomingCol2 + 4, headerY, { width: upcomingCol3 - upcomingCol2 - 8 });
    doc.text("Due Date", upcomingCol3 + 4, headerY, { width: upcomingCol4 - upcomingCol3 - 8 });
    doc.text("Status", upcomingCol4 + 4, headerY, { width: pageWidth - upcomingCol4 - 8 });

    doc.moveDown(0.5);
    let rowY = doc.y;
    doc.fontSize(9).font("Helvetica").fillColor("#333");

    for (let i = 0; i < data.upcoming.length; i++) {
      const u = data.upcoming[i]!;

      if (rowY > doc.page.height - 80) {
        doc.addPage();
        rowY = doc.y;
      }

      if (i % 2 === 0) {
        doc.rect(upcomingCol1 - 4, rowY - 2, pageWidth, 16).fill("#f5f5f5");
      }

      doc.fillColor("#333");
      doc.text(u.vaccine_name, upcomingCol1 + 4, rowY, { width: upcomingCol2 - upcomingCol1 - 8 });
      doc.text(`Dose ${u.dose_number}`, upcomingCol2 + 4, rowY, { width: upcomingCol3 - upcomingCol2 - 8 });
      doc.text(u.due_date, upcomingCol3 + 4, rowY, { width: upcomingCol4 - upcomingCol3 - 8 });

      if (u.status === "due") {
        doc.fillColor("#e53e3e").text("Due", upcomingCol4 + 4, rowY, { width: pageWidth - upcomingCol4 - 8 });
      } else {
        doc.fillColor("#3182ce").text("Upcoming", upcomingCol4 + 4, rowY, { width: pageWidth - upcomingCol4 - 8 });
      }

      rowY += 16;
    }
  }

  // Footer
  const footerTop = doc.page.height - 60;
  doc.fontSize(8).font("Helvetica").fillColor("#999");
  doc.text(
    `Generated by VaxiLink on ${new Date().toLocaleDateString()}`,
    doc.page.margins.left,
    footerTop,
    { align: "center", width: pageWidth },
  );

  doc.end();
  return doc;
}
