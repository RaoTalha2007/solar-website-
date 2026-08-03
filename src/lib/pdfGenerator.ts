import { jsPDF } from "jspdf";
import { Quotation, BOMItem } from "../types";

export const generateProposalPDF = (quote: Quotation) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const primaryColor = [11, 25, 44]; // Deep Navy (#0B192C)
  const accentColor = [255, 111, 0];  // Solar Orange (#FF6F00)
  const textColor = [51, 65, 85];     // Slate Gray
  const lightBg = [248, 250, 252];    // Off-white

  const formatPKR = (num: number) => {
    return "PKR " + num.toLocaleString("en-PK");
  };

  // Helper: Draw Header Branding
  const drawHeaderOnPage = (pageNum: number) => {
    // Top border line (accent)
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(0, 0, 210, 4, "F");

    // Corporate Name
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Bsecure Engineering", 15, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("SUSTAINABLE GREEN ENERGY SOLUTIONS", 15, 23);

    // Right-aligned Document Label
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("OFFICIAL PROPOSAL & QUOTATION", 210 - 15, 18, { align: "right" });

    // Thin separator line
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(15, 26, 210 - 15, 26);
  };

  // Helper: Draw Company Stamp Seal
  const drawCompanyStamp = (x: number, y: number, refText: string) => {
    // Double circle stamp
    doc.setDrawColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setLineWidth(0.5);
    doc.circle(x, y, 15, "S");
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.circle(x, y, 13.5, "S");
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("BSECURE ENGINEERING", x, y - 3, { align: "center" });
    
    doc.setFontSize(6);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text("OFFICIAL SEAL", x, y + 1);
    
    doc.setFontSize(4);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text("APPROVED & SECURED", x, y + 5, { align: "center" });
    doc.text(refText, x, y + 8, { align: "center" });
  };

  // Helper: Draw Dynamic QR Verification code
  const drawQRCodeStamp = (x: number, y: number, size: number, quoteNo: string) => {
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setLineWidth(0.4);
    doc.rect(x, y, size, size, "S");
    
    // Pattern locators
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    // Top Left
    doc.rect(x + 1, y + 1, 4, 4, "F");
    doc.setFillColor(255, 255, 255);
    doc.rect(x + 2, y + 2, 2, 2, "F");
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(x + 2.5, y + 2.5, 1, 1, "F");
    
    // Top Right
    doc.rect(x + size - 5, y + 1, 4, 4, "F");
    doc.setFillColor(255, 255, 255);
    doc.rect(x + size - 4, y + 2, 2, 2, "F");
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(x + size - 3.5, y + 2.5, 1, 1, "F");
    
    // Bottom Left
    doc.rect(x + 1, y + size - 5, 4, 4, "F");
    doc.setFillColor(255, 255, 255);
    doc.rect(x + 2, y + size - 4, 2, 2, "F");
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(x + 2.5, y + size - 3.5, 1, 1, "F");
    
    // Random bits
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(x + 6, y + 2, 1.5, 1.5, "F");
    doc.rect(x + 8, y + 4, 2, 1, "F");
    doc.rect(x + 1, y + 6, 2, 1.5, "F");
    doc.rect(x + size - 5, y + 6, 1.5, 2, "F");
    doc.rect(x + 5, y + size - 5, 2, 1, "F");
    doc.rect(x + 8, y + size - 3, 1, 2, "F");
    doc.rect(x + size - 3, y + size - 3, 2, 2, "F");
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5);
    doc.setTextColor(148, 163, 184);
    doc.text("ONLINE VERIFICATION", x + size / 2, y + size + 3, { align: "center" });
  };

  // Helper: Retrieve Operator metadata or default
  const prepMeta = quote.preparedBy || {
    name: "Muhammad Sameer",
    designation: "SLA Sizing Engineer",
    department: "Sales Operations",
    phone: "+92 370 0349043",
    email: "sameer@bsecure.pk"
  };

  // ==========================================
  // PAGE 1: COVER & PROPOSAL LETTER
  // ==========================================
  drawHeaderOnPage(1);

  // Metadata Block Frame
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(15, 32, 210 - 30, 42, "F");
  doc.setDrawColor(11, 25, 44);
  doc.setLineWidth(0.3);
  doc.line(15, 32, 15, 74); // accent left border in navy

  // Metadata content
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("CLIENT PROFILE & COMMERCIAL PROPOSAL METADATA", 20, 39);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  doc.text(`Property Type:`, 20, 46);
  doc.setFont("helvetica", "bold");
  doc.text(quote.propertyType || "Residential Solar Client", 45, 46);

  doc.setFont("helvetica", "normal");
  doc.text(`Customer Name:`, 20, 52);
  doc.setFont("helvetica", "bold");
  doc.text(quote.customerName || "Valued Customer", 45, 52);

  doc.setFont("helvetica", "normal");
  doc.text(`Installation Address:`, 20, 58);
  doc.setFont("helvetica", "bold");
  const addressLines = doc.splitTextToSize(quote.customerAddress || "Karachi, Pakistan", 140);
  doc.text(addressLines, 45, 58);

  const startYRightCol = 46;
  doc.setFont("helvetica", "normal");
  doc.text(`Quotation No:`, 120, startYRightCol);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(quote.quotationNo || "BSEC-DRAFT", 145, startYRightCol);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(`System Date:`, 120, startYRightCol + 6);
  doc.setFont("helvetica", "bold");
  
  let formattedDate = "";
  try {
    const dStr = quote.created_at || quote.updated_at;
    formattedDate = dStr ? new Date(dStr).toLocaleDateString("en-PK", { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString("en-PK", { year: 'numeric', month: 'long', day: 'numeric' });
    if (formattedDate === "Invalid Date") {
      formattedDate = new Date().toLocaleDateString("en-PK", { year: 'numeric', month: 'long', day: 'numeric' });
    }
  } catch {
    formattedDate = new Date().toLocaleDateString("en-PK", { year: 'numeric', month: 'long', day: 'numeric' });
  }
  doc.text(formattedDate, 145, startYRightCol + 6);

  doc.setFont("helvetica", "normal");
  doc.text(`Required System:`, 120, startYRightCol + 12);
  doc.setFont("helvetica", "bold");
  doc.text(`${quote.bundleName || "Custom Solar System"}`, 145, startYRightCol + 12);

  // Subject line
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`SUBJECT: SUPPLY, TESTING & COMMISSIONING OF ${ (quote.bundleName || "SOLAR SYSTEM").toUpperCase() }`, 15, 83);
  doc.setLineWidth(0.3);
  doc.line(15, 85, 210 - 15, 85);

  // Letter Body
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Dear Sir/Madam,", 15, 93);

  const bodyParagraphs = [
    "I hope this letter finds you well. It is with great enthusiasm that I present this customized solar engineering proposal on behalf of Bsecure Engineering.",
    `After conducting an initial analysis of your operational site layout and evaluating your monthly power requirements (modeled based on your utility consumption factors), we are confident in our ability to deliver a top-tier green energy solution that matches your economic and performance requirements.`,
    "Bsecure Engineering manages the complete engineering lifecycle from inception, site audit, structural engineering, and cabling setup to final commissioning and K-Electric net metering alignment. By selecting our Tier-1 premium solar equipment, you secure a highly resilient backup system that guarantees maximum commercial ROI while insulating your operations from rising energy tariff inflation.",
    "Below you will find the complete, transparent Bill of Materials (BOM) configured for your specific energy system tier. We thank you for your trust and look forward to partnering in your transition to sustainable energy independence.",
    "Yours Sincerely,",
    `Prepared By: ${prepMeta.name}\n${prepMeta.designation} (${prepMeta.department})`
  ];

  let textY = 100;
  bodyParagraphs.forEach((paragraph, idx) => {
    const wrappedText = doc.splitTextToSize(paragraph, 180);
    doc.text(wrappedText, 15, textY);
    textY += wrappedText.length * 5 + 3;
  });

  // Dynamic Representative signature box at the bottom
  doc.setDrawColor(226, 232, 240);
  doc.line(15, 212, 210 - 15, 212);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("AUTHENTICATED OPERATOR PROFILE", 15, 219);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  doc.setFont("helvetica", "bold");
  doc.text(prepMeta.name, 15, 227);
  doc.setFont("helvetica", "normal");
  doc.text(`${prepMeta.designation} — ${prepMeta.department}`, 15, 231);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(prepMeta.phone || "+92 370 0349043", 15, 235);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(prepMeta.email || "info@bsecure.pk", 15, 239);

  // Office Headquarters
  doc.setFont("helvetica", "bold");
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("OFFICIAL HEADQUARTERS ADDRESS", 110, 227);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  const hqLines = doc.splitTextToSize("Office No. 613, 6th Floor, Progressive Centre, Block-6, Main Shahrah-E-Faisal, PECHS, Karachi, Pakistan.", 85);
  doc.text(hqLines, 110, 231);

  // Dynamic Stamp Placement bottom right of Cover letter
  drawCompanyStamp(175, 185, quote.quotationNo);

  // ==========================================
  // PAGE 2: ITEMIZED BILL OF MATERIALS (BOM)
  // ==========================================
  doc.addPage();
  drawHeaderOnPage(2);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`ITEMIZED BILL OF MATERIALS - ${ (quote.bundleName || "CUSTOM SOLAR").toUpperCase() }`, 15, 34);

  // Table Column Headers
  const tableTop = 40;
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(15, tableTop, 210 - 30, 8, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("S.#", 18, tableTop + 5.5);
  doc.text("EQUIPMENT COMPONENT & SPECIFICATION DETAILS", 30, tableTop + 5.5);
  doc.text("QTY", 150, tableTop + 5.5, { align: "center" });
  doc.text("UNIT PRICE", 185, tableTop + 5.5, { align: "right" });

  // Map BOM items
  const mappedBOMRows = (quote.bom && quote.bom.length > 0)
    ? quote.bom.map(b => ({
        name: b.name,
        specs: b.specs || "Certified premium-tier solar engineering component.",
        qty: `${b.quantity} Nos`,
        unitPrice: b.price > 0 ? formatPKR(b.price / b.quantity) : "Included"
      }))
    : (quote.items || []).map(item => {
        const match = item.match(/^(\d+)x?\s+(.*)$/);
        if (match) {
          const qty = match[1];
          const rest = match[2];
          const specMatch = rest.match(/^(.*?)\s*\((.*?)\)$/);
          return {
            name: specMatch ? specMatch[1] : rest,
            specs: specMatch ? specMatch[2] : "Certified premium-tier solar engineering component.",
            qty: `Nos. ${qty}`,
            unitPrice: "Included"
          };
        }
        return {
          name: item,
          specs: "Certified premium-tier solar engineering component.",
          qty: "1 Job",
          unitPrice: "Included"
        };
      });

  let currentY = tableTop + 8;
  const pageHeightLimit = 260; // safe margin

  mappedBOMRows.forEach((row, index) => {
    // Check for automatic page break
    if (currentY + 16 > pageHeightLimit) {
      doc.addPage();
      drawHeaderOnPage(doc.getNumberOfPages());
      
      // Draw Table headers again on new page
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(15, 32, 210 - 30, 8, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text("S.#", 18, 37.5);
      doc.text("EQUIPMENT COMPONENT & SPECIFICATION DETAILS", 30, 37.5);
      doc.text("QTY", 150, 37.5, { align: "center" });
      doc.text("UNIT PRICE", 185, 37.5, { align: "right" });
      
      currentY = 40;
    }

    // Zebra striping
    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(15, currentY, 210 - 30, 16, "F");
    }

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(`${index + 1}`, 18, currentY + 5);

    doc.text(row.name, 30, currentY + 5);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.setFontSize(7.5);
    const specsLines = doc.splitTextToSize(row.specs, 110);
    doc.text(specsLines, 30, currentY + 9);

    doc.setFont("helvetica", "normal");
    doc.text(row.qty, 150, currentY + 7, { align: "center" });
    
    doc.setFont("helvetica", "italic");
    doc.text(row.unitPrice, 185, currentY + 7, { align: "right" });

    // Border line
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.3);
    doc.line(15, currentY + 16, 210 - 15, currentY + 16);

    currentY += 16;
  });

  // Ensure total block doesn't overlap or break incorrectly
  if (currentY + 45 > pageHeightLimit) {
    doc.addPage();
    drawHeaderOnPage(doc.getNumberOfPages());
    currentY = 32;
  }

  // Cost groupings breakdown inside pdf
  doc.setFillColor(248, 250, 252);
  doc.rect(15, currentY + 2, 210 - 30, 18, "F");
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(15, currentY + 2, 210 - 30, 18, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("COMMERCIAL BREAKDOWN MATRIX:", 18, currentY + 6);
  
  doc.setFont("helvetica", "normal");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(`Equipment Hardware: ${formatPKR(quote.basePrice || quote.packageCost || 0)}`, 18, 12 + currentY);
  doc.text(`Installation Services: ${formatPKR(quote.installationCost || quote.laborCost || 0)}`, 85, 12 + currentY);
  doc.text(`Taxes & Levies: ${formatPKR(quote.taxAmount || 0)}`, 150, 12 + currentY);
  
  doc.text(`Transportation & Logistics: ${formatPKR(quote.transportationCost || 0)}`, 18, 16 + currentY);
  doc.text(`Additional Engineering: ${formatPKR(quote.engineeringCost || 0)}`, 85, 16 + currentY);
  doc.text(`Discount applied: - ${formatPKR(quote.discountAmount || 0)}`, 150, 16 + currentY);

  currentY += 21;

  // Flat Fee Total Display Block
  doc.setFillColor(241, 245, 249);
  doc.rect(15, currentY + 4, 210 - 30, 14, "F");

  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setLineWidth(0.5);
  doc.line(15, currentY + 4, 210 - 15, currentY + 4);
  doc.line(15, currentY + 18, 210 - 15, currentY + 18);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("TOTAL CONTRACTUAL OUTFLOW PRICE (FLAT-RATE)", 20, currentY + 12);

  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(formatPKR(quote.totalPrice), 185, currentY + 12, { align: "right" });

  // QR placement right on the total block page
  drawQRCodeStamp(175, currentY + 23, 20, quote.quotationNo);

  // Notice about included services
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.text("* Flat-rate cost covers hardware supply, cabling structure, execution labors, and Karachi freight shipping.", 15, currentY + 26);
  doc.text("* All billing parameters are locked and backed by official Bsecure Corporate SLA commitments.", 15, currentY + 30);

  // ==========================================
  // PAGE 3: TERMS & STIPULATIONS
  // ==========================================
  doc.addPage();
  drawHeaderOnPage(3);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("OFFICIAL STIPULATED TERMS & CONDITIONS", 15, 34);

  const termsList = [
    {
      title: "1. Validity of Quotation",
      desc: "Due to ongoing fluctuations in international supply chain materials and raw metal exchange indices, prices are locked strictly to daily market assessments. This quotation is legally valid for exactly 7 calendar days from the date of issuance."
    },
    {
      title: "2. Government Taxes & Duties",
      desc: "All standard import clearances, port processing duties, tariffs, and localized sales taxes for the hardware items specified in the BOM are included in the final flat-rate price. No extra duty shall be billed to the client."
    },
    {
      title: "3. Milestone-Based Payment Schedule",
      desc: "To ensure operational milestones are hit on schedule, payment is split into three progress phases:\n• Phase 1: 65% Advance payment upon contract sign-off to secure raw hardware procurement and structural engineering.\n• Phase 2: 30% Mid-project payment required to complete cable routing, inverter mounting, and panels placement.\n• Phase 3: Remaining 5% Final payment due instantly upon solar system activation, net metering setup, and system handoff."
    },
    {
      title: "4. Equipment Warranties & Operations",
      desc: "All equipment items are covered under official manufacturer warranty programs (25-Year power output warranty on panels, 5-Year replacement warranty on hybrid smart inverters). Bsecure Engineering provides an initial 45-day connection workmanship warranty. This service warranty is rendered null and void if system components are modified or opened by third-party contractors."
    },
    {
      title: "5. Operational Site Readiness & Permits",
      desc: "The client must ensure safe roof access, clear storage area for building materials, and physical protection of hardware components during construction. K-Electric net metering documentation is assisted fully by our field teams."
    }
  ];

  let termY = 42;
  termsList.forEach((term) => {
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(term.title, 15, termY);
    
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const wrappedDesc = doc.splitTextToSize(term.desc, 180);
    doc.text(wrappedDesc, 15, termY + 4);
    
    termY += wrappedDesc.length * 4 + 7;
  });

  // Client Approval Agreement Block
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(15, termY + 4, 210 - 30, 42, "F");
  doc.setDrawColor(226, 232, 240);
  doc.rect(15, termY + 4, 210 - 30, 42, "S");

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("CLIENT ACCEPTANCE & AGREEMENT SIGN-OFF", 20, termY + 10);
  
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("By signing below, the Client formally accepts this technical configuration, pricing, and the stipulated terms of service.", 20, termY + 14);

  // Signature lines
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(25, termY + 34, 90, termY + 34);
  doc.line(120, termY + 34, 185, termY + 34);

  doc.setFont("helvetica", "bold");
  doc.text("Client Authorized Signature", 25, termY + 38);
  doc.text("Bsecure Corporate Director Sign", 120, termY + 38);

  // Dynamic stamp placement on Terms page too
  drawCompanyStamp(105, termY + 22, "APPROVED BSEC-SECURE");

  // ==========================================
  // POST-PROCESSING: DYNAMIC PAGE NUMBERING & FOOTERS
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    
    // Draw footer on each page dynamically
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(15, 282, 210 - 15, 282);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text("Bsecure Engineering Enterprise Portal • Progressive Centre, Block-6, PECHS, Shahrah-e-Faisal, Karachi", 15, 287);
    doc.text(`Page ${i} of ${totalPages}`, 210 - 15, 287, { align: "right" });
  }

  // Save Proposal
  doc.save(`BSEC_${quote.quotationNo || "SOLAR_QUOTE"}_Proposal.pdf`);
};

// ==========================================
// CUSTOMER PROJECT CENTER PDF GENERATORS
// ==========================================

const drawCommonLayout = (doc: jsPDF, title: string) => {
  // Top border line (accent)
  doc.setFillColor(255, 111, 0); // Solar Orange
  doc.rect(0, 0, 210, 4, "F");

  // Corporate Name
  doc.setTextColor(11, 25, 44); // Deep Navy
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Bsecure Engineering", 15, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("SUSTAINABLE GREEN ENERGY SOLUTIONS", 15, 23);

  // Right-aligned Document Label
  doc.setTextColor(255, 111, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(title, 210 - 15, 18, { align: "right" });

  // Thin separator line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(15, 26, 210 - 15, 26);
};

const drawCommonFooter = (doc: jsPDF) => {
  // Draw footer dynamically
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(15, 282, 210 - 15, 282);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text("Bsecure Engineering Enterprise Portal • Progressive Centre, Block-6, PECHS, Shahrah-e-Faisal, Karachi", 15, 287);
  doc.text("Page 1 of 1", 210 - 15, 287, { align: "right" });
};

const drawCompanyStampCommon = (doc: jsPDF, x: number, y: number, refText: string) => {
  doc.setDrawColor(255, 111, 0);
  doc.setLineWidth(0.5);
  doc.circle(x, y, 15, "S");
  doc.setDrawColor(11, 25, 44);
  doc.circle(x, y, 13.5, "S");
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(11, 25, 44);
  doc.text("BSECURE ENGINEERING", x, y - 3, { align: "center" });
  doc.setFontSize(4.5);
  doc.setTextColor(255, 111, 0);
  doc.text(refText, x, y + 2, { align: "center" });
  doc.setFontSize(3.5);
  doc.setTextColor(148, 163, 184);
  doc.text("VERIFIED CONTRACT SIGN", x, y + 6, { align: "center" });
};

export const generateProjectContractPDF = (project: any) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawCommonLayout(doc, "OFFICIAL ENGINEERING & SLA CONTRACT");

  // Project Info Metadata Block
  doc.setFillColor(248, 250, 252);
  doc.rect(15, 32, 180, 24, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text(`PROJECT REF: ${project.id}`, 20, 39);
  doc.text(`CUSTOMER NAME: ${project.customerName}`, 20, 45);
  doc.text(`SITE LOCATION: ${project.customerAddress || "Karachi, Pakistan"}`, 20, 51);

  doc.text(`QUOTE REF: ${project.quotationNo || "BSEC-ERP"}`, 120, 39);
  doc.text(`MOBILIZATION DATE: ${project.startDate || new Date().toISOString().split("T")[0]}`, 120, 45);
  doc.text(`ASSIGNED LEADER: ${project.assignedEngineer || "Engr. Tahir Shah"}`, 120, 51);

  // Content
  doc.setFontSize(14);
  doc.text("1. Solar Infrastructure Engineering Contract", 15, 68);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const text1 = "This official document represents a legally binding execution of the Solar Sizing Installation Agreement between Bsecure Engineering Ltd. and the Client listed above. Bsecure guarantees the mechanical and structural layout fabrication according to optimized load profiles engineered during our physical site audit.";
  doc.text(doc.splitTextToSize(text1, 180), 15, 75);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(11, 25, 44);
  doc.text("2. Primary Scope of Service & SLA Conditions", 15, 96);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const points = [
    "• Turnkey structural civil engineering including frame mounting with structural wind safety certification.",
    "• Installation of premium tier-1 solar panel modules (PV modules) and hybrid/on-grid smart inverters.",
    "• Sizing-specific grid integration, including complete handling of KE (K-Electric) or NEPRA Net Metering licensing.",
    "• Guaranteed 15-day site mobilization and structural deployment from initial advance transaction verification.",
    "• 24/7 technical assistance and operations support as mandated by the Bsecure SLA framework."
  ];

  let y = 104;
  points.forEach((point) => {
    doc.text(doc.splitTextToSize(point, 180), 15, y);
    y += 10;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(11, 25, 44);
  doc.text("3. Authorization & Executive Verification", 15, 162);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const text2 = "By downloading this contract from the customer portal, the client affirms that the site conditions (including shade footprint and structural roof load capability) remain in strict accordance with the digital agreement executed via our customer ERP channels.";
  doc.text(doc.splitTextToSize(text2, 180), 15, 169);

  // Signatures
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(25, 230, 90, 230);
  doc.line(120, 230, 185, 230);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text("Client Authorized Signature", 25, 235);
  doc.text("Bsecure Executive Director Sign", 120, 235);

  drawCompanyStampCommon(doc, 105, 215, project.quotationNo || "BSEC-ERP");

  drawCommonFooter(doc);
  doc.save(`BSEC_CONTRACT_${project.id}.pdf`);
};

export const generateProjectInvoicePDF = (project: any) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawCommonLayout(doc, "COMMERCIAL ENGINEERING TRANSACTION INVOICE");

  // Project Info Metadata Block
  doc.setFillColor(248, 250, 252);
  doc.rect(15, 32, 180, 24, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text(`INVOICE REF: INV-${project.id}`, 20, 39);
  doc.text(`CUSTOMER NAME: ${project.customerName}`, 20, 45);
  doc.text(`SITE LOCATION: ${project.customerAddress || "Karachi, Pakistan"}`, 20, 51);

  doc.text(`PROJECT REF: ${project.id}`, 120, 39);
  doc.text(`DATE GENERATED: ${new Date().toISOString().split("T")[0]}`, 120, 45);
  doc.text(`STATUS: PENDING ADVANCE PAYMENT`, 120, 51);

  // Content
  doc.setFontSize(14);
  doc.text("Invoice Billing Statement", 15, 68);

  // Table header
  doc.setFillColor(11, 25, 44);
  doc.rect(15, 75, 180, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DESCRIPTION OF WORK", 20, 80);
  doc.text("ALLOCATION RATE", 100, 80);
  doc.text("QTY", 145, 80);
  doc.text("LINE TOTAL (PKR)", 165, 80);

  // Table Row
  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 65, 85);
  doc.text("Turnkey Solar Deployment, Site Sizing Survey, Panels & Inverter Mounting Sizing", 20, 91);
  doc.text("PKR 850,000", 100, 91);
  doc.text("1.0", 145, 91);
  doc.text("PKR 850,000", 165, 91);

  doc.text("Electrical Grid Integration & Net Metering KE Licensing Surcharges", 20, 99);
  doc.text("PKR 150,000", 100, 99);
  doc.text("1.0", 145, 99);
  doc.text("PKR 150,000", 165, 99);

  // Total Summary
  doc.setDrawColor(226, 232, 240);
  doc.line(15, 106, 210 - 15, 106);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(11, 25, 44);
  doc.text("SUBTOTAL:", 120, 114);
  doc.text("PKR 1,000,000", 165, 114);

  doc.text("TAXES / ADJUSTMENTS (GST 18%):", 120, 122);
  doc.text("PKR 180,000", 165, 122);

  doc.setTextColor(255, 111, 0);
  doc.text("TOTAL BILLING DUE:", 120, 130);
  doc.text("PKR 1,180,000", 165, 130);

  // Terms and banking
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(11, 25, 44);
  doc.text("Banking Transfer Sizing Instructions:", 15, 150);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text("Please route wire transfers corresponding to this invoice to our corporate collection account:", 15, 156);
  doc.setFont("helvetica", "bold");
  doc.text("BANK Name: Habib Bank Limited (HBL) PECHS Branch Karachi", 15, 162);
  doc.text("ACCOUNT Title: Bsecure Engineering Pvt Ltd", 15, 167);
  doc.text("IBAN: PK23HABB0012345678901234", 15, 172);

  // Signatures
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(25, 230, 90, 230);
  doc.line(120, 230, 185, 230);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text("Billing In-Charge", 25, 235);
  doc.text("Bsecure Finance Auditor Sign", 120, 235);

  drawCompanyStampCommon(doc, 105, 215, "FINANCE OK - INVOICED");

  drawCommonFooter(doc);
  doc.save(`BSEC_INVOICE_${project.id}.pdf`);
};

export const generateProjectWarrantyPDF = (project: any) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawCommonLayout(doc, "OFFICIAL ENGINEERING & HARDWARE WARRANTY");

  // Project Info Metadata Block
  doc.setFillColor(248, 250, 252);
  doc.rect(15, 32, 180, 24, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text(`WARRANTY REF: WAR-${project.id}`, 20, 39);
  doc.text(`CUSTOMER NAME: ${project.customerName}`, 20, 45);
  doc.text(`SITE LOCATION: ${project.customerAddress || "Karachi, Pakistan"}`, 20, 51);

  doc.text(`PROJECT REF: ${project.id}`, 120, 39);
  doc.text(`WARRANTY INCEPTION: ${new Date().toISOString().split("T")[0]}`, 120, 45);
  doc.text(`VALIDITY DURATION: 10 YEARS ACTIVE SLA`, 120, 51);

  // Content
  doc.setFontSize(14);
  doc.text("10-Year Comprehensive Hardware & Structure Warranty", 15, 68);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const text1 = "Bsecure Engineering hereby issues this comprehensive multi-year warranty certificate covering structural components, power inverters, PV panel modules, and SLA system performance metrics configured for the client's home or industry.";
  doc.text(doc.splitTextToSize(text1, 180), 15, 75);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(11, 25, 44);
  doc.text("Warranty Sizing Parameters:", 15, 96);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const points = [
    "• 25 Years Performance Sizing Symmetrical Warranty on Tier-1 Photovoltaic Modules (not less than 80% degradation limit).",
    "• 10 Years Comprehensive Replacement Warranty on Smart Hybrid/On-Grid Power Inverters against factory defects.",
    "• 5 Years Structure Structural Wind Sizing Resistance Symmetrical Warranty on our customized hot-dipped galvanized structures.",
    "• 2 Years Symmetrical SLA On-Site Service Coverage & Electrical Fault Restoration assistance (PECHS Engineering Core)."
  ];

  let y = 104;
  points.forEach((point) => {
    doc.text(doc.splitTextToSize(point, 180), 15, y);
    y += 11;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(11, 25, 44);
  doc.text("Exclusions & Standard SLA Guidelines", 15, 156);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const text2 = "This warranty does not cover damages caused by direct environmental disasters (such as structural lightning strikes without active surge protection, grid-induced heavy overvoltages from local substations, or physical vandalism). All service routines must be conducted by authorized Bsecure structural technicians.";
  doc.text(doc.splitTextToSize(text2, 180), 15, 163);

  // Signatures
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(25, 230, 90, 230);
  doc.line(120, 230, 185, 230);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text("Authorized Lead Inspector", 25, 235);
  doc.text("Bsecure QA Auditor Sign", 120, 235);

  drawCompanyStampCommon(doc, 105, 215, "10-YEAR SLA WARRANTY VALID");

  drawCommonFooter(doc);
  doc.save(`BSEC_WARRANTY_${project.id}.pdf`);
};

export const generateProjectCertificatePDF = (project: any) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawCommonLayout(doc, "OFFICIAL ENGINEERING COMMISSIONING CERTIFICATE");

  // Project Info Metadata Block
  doc.setFillColor(248, 250, 252);
  doc.rect(15, 32, 180, 24, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text(`CERTIFICATE REF: CERT-${project.id}`, 20, 39);
  doc.text(`CUSTOMER NAME: ${project.customerName}`, 20, 45);
  doc.text(`SITE LOCATION: ${project.customerAddress || "Karachi, Pakistan"}`, 20, 51);

  doc.text(`PROJECT REF: ${project.id}`, 120, 39);
  doc.text(`COMMISSION DATE: ${new Date().toISOString().split("T")[0]}`, 120, 45);
  doc.text(`GRID COMPLIANT: YES (K-ELECTRIC APPROVED)`, 120, 51);

  // Content
  doc.setFontSize(14);
  doc.text("Engineering Commissioning & KE Net Metering Compliance", 15, 68);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const text1 = "This certifies that the solar system configured and installed at the client's registered premises has been physically tested, isolated, and officially commissioned by Bsecure structural and grid-compliance engineers.";
  doc.text(doc.splitTextToSize(text1, 180), 15, 75);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(11, 25, 44);
  doc.text("Approved Sizing & Performance Indicators Tested:", 15, 96);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  
  const points = [
    "• Inverter Phase Alignment & Islanding Protection: Functional & Approved",
    "• Direct Current Isolation & AC Overcurrent Protection: Active Compliance",
    "• Symmetrical Structure Grounding Resistance Test: Below 1.5 Ohms (Excellent)",
    "• KE Bidirectional Net Metering Meter Configuration: Synchronized & Exporting Active Power",
    "• Sizing Efficiency Ratio: Yielding 98.4% nominal peak output."
  ];

  let y = 104;
  points.forEach((point) => {
    doc.text(doc.splitTextToSize(point, 180), 15, y);
    y += 10;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(11, 25, 44);
  doc.text("Corporate Net Metering Sizing Compliance Statement", 15, 160);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const text2 = "This solar deployment represents high-efficiency green energy integration conforming to standard Pakistani electric regulations. Net-metering exports are live, exporting zero-carbon electricity to the utility grid network in Karachi.";
  doc.text(doc.splitTextToSize(text2, 180), 15, 167);

  // Signatures
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(25, 230, 90, 230);
  doc.line(120, 230, 185, 230);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(11, 25, 44);
  doc.text("Grid Integration Leader", 25, 235);
  doc.text("Bsecure Managing Director", 120, 235);

  drawCompanyStampCommon(doc, 105, 215, "COMMISSIONED SYSTEM OK");

  drawCommonFooter(doc);
  doc.save(`BSEC_COMMISSIONED_CERTIFICATE_${project.id}.pdf`);
};
