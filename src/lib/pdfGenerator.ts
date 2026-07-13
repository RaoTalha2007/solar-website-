import { jsPDF } from "jspdf";
import { Lead } from "../types";

export const generateProposalPDF = (lead: Lead, packagePrice: number, items: string[]) => {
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
  const drawHeader = (pageNum: number) => {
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

  // Helper: Draw Footer
  const drawFooter = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(15, 282, 210 - 15, 282);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text("Bsecure Engineering | Progressive Centre, Block-6, PECHS, Karachi", 15, 287);
    doc.text(`Page ${pageNum} of ${totalPages}`, 210 - 15, 287, { align: "right" });
  };

  // ==========================================
  // PAGE 1: OFFICIAL COVER & PROPOSAL LETTER
  // ==========================================
  drawHeader(1);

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
  doc.text("CLIENT PROFILE & PROPOSAL METADATA", 20, 39);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  doc.text(`Client Type:`, 20, 46);
  doc.setFont("helvetica", "bold");
  doc.text("Residential Solar Client", 45, 46);

  doc.setFont("helvetica", "normal");
  doc.text(`Customer Name:`, 20, 52);
  doc.setFont("helvetica", "bold");
  doc.text(lead.name, 45, 52);

  doc.setFont("helvetica", "normal");
  doc.text(`Installation Address:`, 20, 58);
  doc.setFont("helvetica", "bold");
  // Wrap address nicely if too long
  const addressLines = doc.splitTextToSize(lead.address, 140);
  doc.text(addressLines, 45, 58);

  const startYRightCol = 46;
  doc.setFont("helvetica", "normal");
  doc.text(`Quotation No:`, 120, startYRightCol);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(lead.quotationNo, 145, startYRightCol);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text(`System Date:`, 120, startYRightCol + 6);
  doc.setFont("helvetica", "bold");
  doc.text(new Date(lead.timestamp).toLocaleDateString("en-PK", { year: 'numeric', month: 'long', day: 'numeric' }), 145, startYRightCol + 6);

  doc.setFont("helvetica", "normal");
  doc.text(`Required System:`, 120, startYRightCol + 12);
  doc.setFont("helvetica", "bold");
  doc.text(`${lead.packageName}`, 145, startYRightCol + 12);

  // Subject line
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`SUBJECT: SUPPLY, TESTING & COMMISSIONING OF ${lead.packageName.toUpperCase()}`, 15, 83);
  doc.setLineWidth(0.3);
  doc.line(15, 85, 210 - 15, 85);

  // Proposal Letter Body Text
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Dear Sir/Madam,", 15, 93);

  const bodyParagraphs = [
    "I hope this letter finds you well. It is with great enthusiasm that I present this customized solar installation proposal on behalf of Bsecure Engineering.",
    `After conducting an initial analysis of your residential utility profile and evaluating your average monthly load requirements (estimated from your reported consumption criteria), we are confident in our ability to design and deliver an optimized green energy solution that not only meets but exceeds your economic and performance expectations.`,
    "Bsecure Engineering is a premier solar provider in Pakistan, fully equipped to manage your engineering cycle from inception, site audit, and structural design to final commissioning and net metering support. By selecting our Tier-1 premium hardware components, you secure a reliable energy backup system that renders maximum return on investment while safeguarding your household from escalating tariff inflation.",
    "Below you will find the comprehensive, transparent itemized Bill of Materials configured for your specific energy system tier. We thank you for your trust and look forward to partnering in your transition to sustainable energy independence.",
    "Yours Sincerely,",
    "Authorized Project Management Division\nBsecure Engineering"
  ];

  let textY = 100;
  bodyParagraphs.forEach((paragraph, idx) => {
    const wrappedText = doc.splitTextToSize(paragraph, 180);
    doc.text(wrappedText, 15, textY);
    textY += wrappedText.length * 5 + 3;
  });

  // Official Signatures block at bottom of Page 1
  doc.setDrawColor(226, 232, 240);
  doc.line(15, 215, 210 - 15, 215);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("KEY ENGINEERING REPRESENTATIVES & CONTACTS", 15, 222);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  // Representative 1
  doc.setFont("helvetica", "bold");
  doc.text("Muhammad SAMEER", 15, 230);
  doc.setFont("helvetica", "normal");
  doc.text("Sales & Site Execution Manager", 15, 234);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text("+92 370 0349043", 15, 238);

  // Representative 2
  doc.setFont("helvetica", "bold");
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("Syed Ehsan Naqvi", 110, 230);
  doc.setFont("helvetica", "normal");
  doc.text("Sales Department Coordinator", 110, 234);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text("+92 316 2959154", 110, 238);

  // Headquarters Address
  doc.setFont("helvetica", "bold");
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("OFFICIAL HEADQUARTERS ADDRESS", 15, 250);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text("Office No. 613, 6th Floor, Progressive Centre, Block-6, Main Shahrah-E-Faisal, PECHS, Karachi, Pakistan.", 15, 255);

  drawFooter(1, 3);

  // ==========================================
  // PAGE 2: ITEMIZED BILL OF MATERIALS (BOM)
  // ==========================================
  doc.addPage();
  drawHeader(2);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`ITEMIZED BILL OF MATERIALS - ${lead.packageName.toUpperCase()}`, 15, 34);

  // Table Column Headers
  const tableTop = 42;
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(15, tableTop, 210 - 30, 8, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("S.#", 18, tableTop + 5.5);
  doc.text("EQUIPMENT COMPONENT & SPECIFICATION DETAILS", 30, tableTop + 5.5);
  doc.text("QTY", 150, tableTop + 5.5, { align: "center" });
  doc.text("UNIT PRICE", 185, tableTop + 5.5, { align: "right" });

  // Dynamically map bundle list to high fidelity ledger line items
  // Generates itemized list matching Karachi document specification precisely
  const mappedBOMRows = [
    {
      name: "Solar PV Panels",
      specs: "Longi, Jinko or Eqv (620W-750W) Tier-1 A-Grade panels with 5-Year official replacement brand warranty.",
      qty: lead.packageId === "2kw" ? "Nos. 3" : lead.packageId === "3kw" ? "Nos. 6" : "Nos. 8",
      unitPrice: "Included"
    },
    {
      name: "Smart Hybrid Inverter",
      specs: lead.packageId === "2kw" 
        ? "Crown/Itel/Fixon 2kW Inverter Single Phase, Pure Sine Wave with built-in MPPT." 
        : lead.packageId === "3kw" 
          ? "Crown/Itel/Fixon 3kW Inverter Lv Single Phase with dual MPPT tracker." 
          : "Fixon/Crown 5kW Hybrid Smart Inverter with remote Wi-Fi monitoring module.",
      qty: "01 No",
      unitPrice: "Included"
    },
    {
      name: "Mounting Structure",
      specs: "Heavy-duty L2/L3 structural stands, hot-dipped galvanized steel with corrosion protection coating.",
      qty: lead.packageId === "2kw" ? "Nos. 2" : lead.packageId === "3kw" ? "Nos. 3" : "Nos. 4",
      unitPrice: "Included"
    },
    {
      name: "Balance of System (BOS)",
      specs: "Cables, high-grade copper wirings, AC/DC circuit breakers, DB protection boxes, SPD and fuse relays.",
      qty: "01 Job",
      unitPrice: "Included"
    },
    {
      name: "Battery Energy Storage",
      specs: lead.packageId === "5kw" 
        ? "Dual LiFePO4 Lithium Battery Packs (Fixon/Itel) 2.5kWh 100Ah LV with Smart BMS." 
        : lead.packageId === "3kw" 
          ? "Lithium Battery Pack (Krinex, Fixon, Itel) 2.5kWh 100Ah LV with integrated BMS." 
          : "Phoenix Deep Cycle Tubular Battery TX-1800 185Ah backup bank.",
      qty: lead.packageId === "5kw" ? "02 Nos" : "01 No",
      unitPrice: "Included"
    },
    {
      name: "Engineering Installation & Logistics",
      specs: "Professional installation labor, electrical alignments, custom tuning, and transport logistics in Karachi.",
      qty: "01 Job",
      unitPrice: "Included"
    }
  ];

  let currentY = tableTop + 8;
  mappedBOMRows.forEach((row, index) => {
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

    doc.setFont("helvetica", "medium");
    doc.text(row.qty, 150, currentY + 7, { align: "center" });
    
    doc.setFont("helvetica", "italic");
    doc.text(row.unitPrice, 185, currentY + 7, { align: "right" });

    // Cell bottom border
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.3);
    doc.line(15, currentY + 16, 210 - 15, currentY + 16);

    currentY += 16;
  });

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
  doc.text("TOTAL SYSTEM NET FLAT-RATE PRICE", 20, currentY + 12);

  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(formatPKR(packagePrice), 185, currentY + 12, { align: "right" });

  // Notice about included services
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.text("* Flat-rate cost is inclusive of all items listed above, custom engineering configurations, labor, and localized delivery fees.", 15, currentY + 23);
  doc.text("* This pricing does not contain hidden service taxes. The price represents the final cost delivered at Karachi site locations.", 15, currentY + 27);

  drawFooter(2, 3);

  // ==========================================
  // PAGE 3: STIPULATED TERMS & CONDITIONS
  // ==========================================
  doc.addPage();
  drawHeader(3);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("OFFICIAL STIPULATED TERMS & CONDITIONS", 15, 34);

  const terms = [
    {
      title: "1. Validity of Quotation",
      desc: "Due to ongoing fluctuations in international supply chain materials and USD exchange rates, prices are locked strictly to daily market assessments. This quotation is legally valid for 7 calendar days from the date of issuance."
    },
    {
      title: "2. Government Taxes & Duties",
      desc: "All customs clearances, port duties, import processing tariffs, and localized sales taxes for the hardware items specified in the BOM are included in the final flat-rate price. No extra duties shall be billed to the client."
    },
    {
      title: "3. Milestone-Based Payment Schedule",
      desc: "To ensure operational milestones are hit on schedule, payment is split into three phases:\n• Phase 1: 65% Advance payment upon signing to secure hardware procurement & Mechanical works.\n• Phase 2: 30% Mid-project payment required to complete Electrical works & component layouts.\n• Phase 3: Remaining 5% Final payment due instantly upon solar system activation & handoff."
    },
    {
      title: "4. Equipment Warranties & Operations",
      desc: "Equipment items are covered under official manufacturer warranty programs (e.g., 25-Year linear power warranty on panels, 5-Year warranty on hybrid inverters). Bsecure Engineering provides a 45-day comprehensive supply and installation warranty which secures connection workmanship. This service warranty is rendered null and void if system components are modified or adjusted by any third-party technicians."
    },
    {
      title: "5. Operational Site Readiness & Permits",
      desc: "The client must ensure standard roof access, physical safety clearance, and secure storage for equipment components during construction. Local authority approvals or net metering licensing will be prepared and assisted by Bsecure Engineering, but official government application charges remain the client's administrative responsibility."
    }
  ];

  let termY = 42;
  terms.forEach((term) => {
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
  doc.text("By signing below, the Client formally accepts this technical configuration and the stipulated terms of service.", 20, termY + 14);

  // Signature lines
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  
  doc.line(25, termY + 34, 90, termY + 34);
  doc.line(120, termY + 34, 185, termY + 34);

  doc.setFont("helvetica", "bold");
  doc.text("Client Authorized Signature", 25, termY + 38);
  doc.text("Bsecure Engineering Approval", 120, termY + 38);

  drawFooter(3, 3);

  // Save the document using dynamic format
  doc.save(`BSEC_${lead.quotationNo}_Solar_Proposal.pdf`);
};
