import React from "react";
import { motion } from "motion/react";
import { Lead, SolarBundle, Quotation } from "../types";
import { 
  Download, 
  CheckCircle, 
  FileText, 
  Phone, 
  MapPin, 
  Printer, 
  ArrowLeft, 
  PenTool, 
  XCircle, 
  AlertTriangle, 
  ShieldAlert, 
  Check 
} from "lucide-react";
import { generateProposalPDF } from "../lib/pdfGenerator";

interface QuotationLedgerProps {
  lead: Lead;
  bundle: SolarBundle;
  onClose: () => void;
  isCustomerView?: boolean;
  onApprove?: (signatureName: string) => Promise<void>;
  onReject?: (reason: string) => Promise<void>;
  currentStatus?: string;
  signature?: string;
  signedAt?: string;
  rejectionReason?: string;
}

export default function QuotationLedger({ 
  lead, 
  bundle, 
  onClose,
  isCustomerView = false,
  onApprove,
  onReject,
  currentStatus = "Draft",
  signature,
  signedAt,
  rejectionReason
}: QuotationLedgerProps) {
  const [signatureName, setSignatureName] = React.useState("");
  const [rejectReason, setRejectReason] = React.useState("");
  const [actionType, setActionType] = React.useState<"approve" | "reject" | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submissionError, setSubmissionError] = React.useState("");
  const [submissionSuccess, setSubmissionSuccess] = React.useState("");

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signatureName.trim()) {
      setSubmissionError("Digital signature is required.");
      return;
    }
    setIsSubmitting(true);
    setSubmissionError("");
    setSubmissionSuccess("");
    try {
      if (onApprove) {
        await onApprove(signatureName);
        setSubmissionSuccess("Proposal successfully approved and accepted! Generating project pipeline...");
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } catch (err: any) {
      setSubmissionError(err.message || "Approval submission failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      setSubmissionError("Please provide a reason for declining the quotation.");
      return;
    }
    setIsSubmitting(true);
    setSubmissionError("");
    setSubmissionSuccess("");
    try {
      if (onReject) {
        await onReject(rejectReason);
        setSubmissionSuccess("Proposal has been declined.");
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } catch (err: any) {
      setSubmissionError(err.message || "Rejection submission failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = () => {
    const quote: Quotation = {
      id: "quote-ledger-" + Date.now(),
      quotationNo: lead.quotationNo || "BSEC-DRAFT",
      leadId: lead.id || "manual",
      customerName: lead.name || "Valued Customer",
      customerEmail: lead.email || "info@bsecure.com.pk",
      customerPhone: lead.phone || "+92 370 0349043",
      customerAddress: lead.address || "Karachi, Pakistan",
      bundleId: bundle.id || "custom",
      bundleName: lead.packageName || bundle.name || "Custom System",
      basePrice: bundle.price,
      laborCost: bundle.installationCost || bundle.laborCost || 0, // compatibility
      installationCost: bundle.installationCost || bundle.laborCost || 0,
      transportationCost: bundle.transportationCost || 0,
      discountAmount: bundle.discount || 0,
      totalPrice: bundle.price,
      status: "Draft",
      items: bundle.items || [],
      created_at: lead.timestamp || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      bom: (bundle.items || []).map((item, idx) => {
        const match = item.match(/^(\d+)x?\s+(.*)$/);
        const qty = match ? parseInt(match[1]) : 1;
        const rest = match ? match[2] : item;
        const specMatch = rest.match(/^(.*?)\s*\((.*?)\)$/);
        return {
          id: `bom-ledger-${idx}`,
          name: specMatch ? specMatch[1] : rest,
          category: "Other",
          quantity: qty,
          price: 0,
          cost: 0,
          specs: specMatch ? specMatch[2] : "Standard Component",
          warranty: "Standard Warranty"
        };
      })
    };
    generateProposalPDF(quote);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-slate-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8 border-t-4 border-brand-orange">
      <div className="max-w-4xl mx-auto mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-orange bg-white px-4 py-2 rounded-md shadow-xs border border-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Solar Packages
        </button>

        <div className="flex gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 text-sm font-semibold text-brand-navy hover:bg-slate-100 bg-white px-4 py-2 rounded-md shadow-xs border border-slate-200 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Ledger
          </button>
          
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 text-sm font-bold text-white bg-brand-orange hover:bg-brand-orange-hover px-5 py-2 rounded-md shadow-sm hover:shadow-md transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Official PDF
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto bg-white shadow-xl border border-slate-200/60 rounded-xl overflow-hidden print:shadow-none print:border-none"
        id="proposal-document"
      >
        {/* SUCCESS HIGHLIGHT BAR (Will hide on print) */}
        {isCustomerView ? (
          <>
            {(currentStatus === "Accepted" || currentStatus === "Approved") && (
              <div className="bg-emerald-600 text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  <span>Assalam-o-Alaikum! This proposal has been formally approved and digitally accepted. Site mobilization and engineering setup is active.</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono bg-emerald-700/50 px-3 py-1.5 rounded text-emerald-100 uppercase tracking-widest font-bold">
                  PROPOSAL ACCEPTED
                </div>
              </div>
            )}
            {currentStatus === "Rejected" && (
              <div className="bg-red-600 text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <XCircle className="w-5 h-5 shrink-0" />
                  <span>This solar proposal has been declined/rejected. Rejection Comment: "{rejectionReason || "None"}"</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono bg-red-700/50 px-3 py-1.5 rounded text-red-100 uppercase tracking-widest font-bold">
                  PROPOSAL DECLINED
                </div>
              </div>
            )}
            {currentStatus !== "Accepted" && currentStatus !== "Approved" && currentStatus !== "Rejected" && (
              <div className="bg-brand-navy text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <AlertTriangle className="w-5 h-5 text-brand-orange shrink-0 animate-bounce" />
                  <span>Pending Your Digital Signature: Please review the customized configuration and sign below to trigger site deployment.</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono bg-brand-orange px-3 py-1.5 rounded text-white uppercase tracking-widest font-bold animate-pulse">
                  PENDING SIGNATURE
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-emerald-600 text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>Quotation Generated Successfully! Bsecure SLAs Are Now Live on Your Account.</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono bg-emerald-700/50 px-3 py-1.5 rounded text-emerald-100 uppercase tracking-widest font-bold">
              SLA ACTIVE
            </div>
          </div>
        )}

        {/* PAGE 1: DOCUMENT COVER & PROPOSAL LETTER */}
        <div className="p-8 sm:p-12 space-y-8 border-b border-slate-100 relative min-h-[960px] flex flex-col justify-between">
          <div className="space-y-8">
            {/* Header branding */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-slate-100">
              <div className="space-y-1">
                <h1 className="text-3xl font-bold font-display tracking-tight text-brand-navy">
                  Bsecure Engineering
                </h1>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Sustainable Green Energy Solutions
                </p>
              </div>
              <div className="text-right sm:text-right">
                <span className="inline-block px-3 py-1 bg-orange-50 text-brand-orange font-mono font-bold text-xs rounded border border-orange-100 tracking-wider">
                  OFFICIAL PROPOSAL & QUOTATION
                </span>
                <p className="text-xs text-slate-400 mt-1.5 font-mono">
                  Ref: {lead.quotationNo}
                </p>
              </div>
            </div>

            {/* Metadata Box */}
            <div className="bg-slate-50 border-l-4 border-brand-navy p-5 rounded-r-lg grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-6">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Proposal Date
                </span>
                <span className="text-sm font-semibold text-brand-navy">
                  {new Date(lead.timestamp).toLocaleDateString("en-PK", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                  })}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  System Reference
                </span>
                <span className="text-sm font-bold text-brand-orange">
                  {lead.packageName} (Hybrid)
                </span>
              </div>

              <div className="space-y-1 md:col-span-2 border-t border-slate-200/60 pt-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Prepared For (Client profile)
                </span>
                <span className="text-base font-bold text-brand-navy block">{lead.name}</span>
                <span className="text-xs text-slate-500 block leading-relaxed">{lead.address}</span>
              </div>
            </div>

            {/* Subject heading */}
            <div className="pt-2">
              <h2 className="text-lg font-bold font-display text-brand-navy uppercase tracking-tight border-b-2 border-slate-100 pb-2">
                Subject: Supply, Installation & Testing of {lead.packageName.toUpperCase()}
              </h2>
            </div>

            {/* Proposal body letter */}
            <div className="text-sm text-slate-600 space-y-4 leading-relaxed font-sans">
              <p>Dear Sir/Madam,</p>
              <p>
                I hope this letter finds you well. It is with great enthusiasm that I present this customized solar installation proposal on behalf of <strong>Bsecure Engineering</strong>.
              </p>
              <p>
                After conducting an initial analysis of your residential utility profile and evaluating your average monthly load requirements (calculated based on your consumption value of <strong>PKR {lead.monthlyBill.toLocaleString("en-PK")}</strong>), we are confident in our ability to design and deliver an optimized green energy solution that not only meets but exceeds your economic and performance expectations.
              </p>
              <p>
                Bsecure Engineering is well-equipped to successfully manage solar projects from inception, site audit, and structural design to final commissioning and net metering support. By selecting our Tier-1 premium hardware components, you secure a reliable energy backup system that renders maximum return on investment while safeguarding your household from escalating tariff inflation.
              </p>
              <p>
                Below you will find the comprehensive, transparent itemized Bill of Materials configured for your specific energy system tier. We thank you for your trust and look forward to partnering in your transition to sustainable energy independence.
              </p>
              <p className="pt-2">
                Yours Sincerely,
                <br />
                <span className="font-bold text-brand-navy block mt-1">Authorized Project Management Division</span>
                <span className="text-xs text-slate-400">Bsecure Engineering</span>
              </p>
            </div>
          </div>

          {/* Official Signatures footer block of Page 1 */}
          <div className="border-t border-slate-100 pt-8 mt-12 bg-slate-50/50 -mx-8 -mb-8 sm:-mx-12 sm:-mb-12 p-8 sm:p-12">
            <h4 className="text-xs font-bold text-brand-navy tracking-wider uppercase mb-4">
              Corporate Representative Contacts
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="border-l-2 border-brand-orange pl-3">
                <span className="font-bold text-brand-navy block">Muhammad SAMEER</span>
                <span className="text-xs text-slate-500 block">Sales & Site Execution Executive Manager</span>
                <a href="tel:+923700349043" className="text-xs font-bold text-brand-orange hover:underline block mt-1">
                  +92 370 0349043
                </a>
              </div>
              <div className="border-l-2 border-brand-orange pl-3">
                <span className="font-bold text-brand-navy block">Syed Ehsan Naqvi</span>
                <span className="text-xs text-slate-500 block">Sales Department Coordinator</span>
                <a href="tel:+923162959154" className="text-xs font-bold text-brand-orange hover:underline block mt-1">
                  +92 316 2959154
                </a>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-200/60 flex items-start gap-2 text-xs text-slate-500">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>
                  Office No. 613, 6th Floor, Progressive Centre, Block-6, Main Shahrah-E-Faisal, PECHS, Karachi, Pakistan.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PAGE 2: ITEMIZED BILL OF MATERIALS TABLE */}
        <div className="p-8 sm:p-12 space-y-6 border-b border-slate-100 min-h-[960px]">
          <div>
            <h3 className="text-xl font-bold font-display text-brand-navy">
              SUPPLY INSTALLATION {bundle.capacity.toUpperCase()} HYBRID SOLAR SYSTEM
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Bill of Materials (BOM) & Equipment Specifications
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-navy text-white text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-bold text-center rounded-l">S.No</th>
                  <th className="py-3.5 px-4 font-bold">Equipment Component & Details</th>
                  <th className="py-3.5 px-4 font-bold text-center">Qty</th>
                  <th className="py-3.5 px-4 font-bold text-right rounded-r">Price (PKR)</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">1</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Solar Panels Tier-1</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Longi, Jinko or Eqv (620w-750w) Tier-1 A-Grade with 5-Year official brand warranty.
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">
                    {bundle.id === "2kw" ? "03 Nos" : bundle.id === "3kw" ? "06 Nos" : "08 Nos"}
                  </td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">2</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Smart Hybrid Inverter</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      {bundle.id === "2kw" 
                        ? "Crown/Itel/Fixon 2kW Inverter Lv Single Phase" 
                        : bundle.id === "3kw"
                          ? "Crown/Itel/Fixon 3kW Inverter Lv Single Phase"
                          : "Fixon/Crown 5kW Hybrid Smart Inverter with Dual MPPT"}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">01 No</td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">3</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Mounting Structure Stand</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Hot-dipped Galvanized Heavy Duty L2 Stands with corrosion protection coatings.
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">
                    {bundle.id === "2kw" ? "02 Nos" : bundle.id === "3kw" ? "03 Nos" : "04 Nos"}
                  </td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">4</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Balance of System (BOS)</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      AC/DC copper cabling, smart breakers, terminal protection box, SPD protection, & fuse switches.
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">01 Job</td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">5</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Battery Storage Banks</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      {bundle.id === "5kw" 
                        ? "Dual Lithium Battery Packs (Krinex/Fixon) 2.5Kwh 100AH LV"
                        : bundle.id === "3kw"
                          ? "Battery Lithium (Krinex, Fixon, Itel) 2.5Kwh 100AH Lv"
                          : "High Capacity deep-cycle tubular battery setup for optimized storage."}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">
                    {bundle.id === "5kw" ? "02 Nos" : "01 No"}
                  </td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                <tr className="hover:bg-slate-50/50">
                  <td className="py-4 px-4 text-center font-semibold text-brand-navy">6</td>
                  <td className="py-4 px-4">
                    <span className="font-bold text-brand-navy block">Engineering Installation & Logistics</span>
                    <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                      Professional mechanical assembly, structural testing, cabling connections, and shipping inside Karachi.
                    </p>
                  </td>
                  <td className="py-4 px-4 text-center font-semibold text-slate-600">01 Job</td>
                  <td className="py-4 px-4 text-right font-medium text-slate-500 italic">Included</td>
                </tr>

                {/* Flat Fee Highlight Row */}
                <tr className="bg-slate-100/80 font-bold border-t-2 border-brand-navy">
                  <td colSpan={3} className="py-5 px-4 text-brand-navy font-display text-sm">
                    NET SYSTEM COOPERATION FLAT-RATE VALUE:
                  </td>
                  <td className="py-5 px-4 text-right text-brand-orange text-lg font-mono">
                    PKR {bundle.price.toLocaleString("en-PK")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-orange-50/40 p-4 rounded-lg border border-orange-100 text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <p className="font-bold text-brand-orange">Important Flat-Fee Scope Note:</p>
            <p>
              This pricing is complete and covers hardware logistics, structures, cabling, installation, and custom project execution. There are no surprise or hidden billing terms. Permitting costs with K-Electric for net metering are assisted fully by our field crews.
            </p>
          </div>
        </div>

        {/* PAGE 3: TERMS AND AGREEMENT */}
        <div className="p-8 sm:p-12 space-y-8 min-h-[960px] flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="text-xl font-bold font-display text-brand-navy border-b pb-3 border-slate-100">
              STIPULATED TERMS & CONDITIONS
            </h3>

            <div className="space-y-5 text-sm leading-relaxed">
              <div>
                <h4 className="font-bold text-brand-navy">1. Validity of Quotation</h4>
                <p className="text-xs text-slate-600 mt-1">
                  All equipment quotes are governed by local market index pricing. This budget proposal is guaranteed valid for exactly <strong>7 calendar days</strong> from the date of submission.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-brand-navy">2. Local Government Taxes</h4>
                <p className="text-xs text-slate-600 mt-1">
                  All standard import fees, port duties, clearances, and local government taxes for the hardware items specified above are fully included in the flat rate.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-brand-navy">3. Milestone-Based Payment Terms</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Payments must be settled in three distinct progress milestones:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2 text-xs font-semibold text-brand-navy">
                  <div className="p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-brand-orange text-sm font-bold">Phase 1: 65% Advance</span>
                    <p className="text-[10px] text-slate-500 mt-1 font-normal">Mechanical structural setup & material procurement</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-brand-orange text-sm font-bold">Phase 2: 30% Progress</span>
                    <p className="text-[10px] text-slate-500 mt-1 font-normal">Electrical distribution & solar panel assembly</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="text-brand-orange text-sm font-bold">Phase 3: 5% Handoff</span>
                    <p className="text-[10px] text-slate-500 mt-1 font-normal">Final testing, inverter calibration & system handoff</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-brand-navy">4. System Warranties & After-Sales</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Warranties on solar panels (25-Year liner output) and hybrid inverters (5-Year brand warranty) are supported directly by original manufacturing brands. Bsecure Engineering provides a <strong>45-day installation workmanship warranty</strong>. This installation service warranty is void if any electrical layout is modified or opened by third-party contractors.
                </p>
              </div>
            </div>
          </div>

          {/* Signature Block */}
          <div className="mt-12 space-y-12">
            <div className="bg-slate-50 p-4 border border-slate-100 rounded text-xs text-slate-500 text-center">
              By signing below, the Client formally accepts this technical configuration and the stipulated terms of service.
            </div>
            
            <div className="grid grid-cols-2 gap-12 pt-6 font-sans">
              <div className="space-y-2 text-center">
                <div className="h-16 flex items-end justify-center pb-2">
                  {currentStatus === "Accepted" || currentStatus === "Approved" ? (
                    <div className="text-center">
                      <span className="font-serif text-brand-orange text-xl italic font-black block tracking-wider">
                        {signature || lead.name}
                      </span>
                      <span className="text-[9px] font-mono text-slate-400 block uppercase mt-0.5">
                        Digitally Signed @ {signedAt ? new Date(signedAt).toLocaleString() : new Date().toLocaleDateString()}
                      </span>
                    </div>
                  ) : currentStatus === "Rejected" ? (
                    <span className="font-serif text-red-600 text-sm uppercase font-bold tracking-widest line-through">
                      DECLINED / REJECTED
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-slate-300 italic">Signature / Digital ID Stamp</span>
                  )}
                </div>
                <div className="border-t border-slate-400 pt-2 text-xs">
                  <span className="font-bold text-brand-navy block">{lead.name}</span>
                  <span className="text-slate-400">Client Sign-off</span>
                </div>
              </div>

              <div className="space-y-2 text-center font-sans">
                <div className="h-16 flex items-end justify-center pb-2">
                  {currentStatus === "Accepted" || currentStatus === "Approved" ? (
                    <div className="text-center">
                      <span className="text-xs font-mono text-brand-orange italic font-extrabold block">BSEC AUTO-APPROVED</span>
                      <span className="text-[9px] font-mono text-slate-400 block uppercase mt-0.5">Project Pipelines Incepted</span>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-brand-orange italic font-bold">BSEC Approved</span>
                  )}
                </div>
                <div className="border-t border-slate-400 pt-2 text-xs">
                  <span className="font-bold text-brand-navy block">Authorized Director</span>
                  <span className="text-slate-400">Bsecure Engineering Seal</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </motion.div>

      {/* PORTAL INTERACTIVE SIGN-OFF PANEL (Visible in Customer View when status is pending) */}
      {isCustomerView && (currentStatus !== "Accepted" && currentStatus !== "Approved" && currentStatus !== "Rejected") && (
        <div className="max-w-4xl mx-auto mt-8 bg-white border border-slate-200 shadow-lg rounded-xl overflow-hidden p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-black text-brand-navy uppercase tracking-tight flex items-center gap-2">
              <PenTool className="w-5 h-5 text-brand-orange" />
              Client Contract Authorization & Sizing Sign-off
            </h3>
            <p className="text-slate-500 text-xs mt-1">
              Please review the quotation document above. Select your decision below to digitally sign and trigger the Bsecure engineering and installation pipeline.
            </p>
          </div>

          {submissionError && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-800 text-xs font-semibold flex items-center gap-2 rounded-r">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <span>{submissionError}</span>
            </div>
          )}

          {submissionSuccess && (
            <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 text-emerald-800 text-xs font-semibold flex items-center gap-2 rounded-r">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>{submissionSuccess}</span>
            </div>
          )}

          {!actionType ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => { setActionType("approve"); setSubmissionError(""); }}
                className="py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm uppercase tracking-wider transition-colors shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle className="w-5 h-5" />
                Digitally Approve & Sign
              </button>

              <button
                type="button"
                onClick={() => { setActionType("reject"); setSubmissionError(""); }}
                className="py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold rounded-lg text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
                Decline Proposal
              </button>
            </div>
          ) : actionType === "approve" ? (
            <form onSubmit={handleApproveSubmit} className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Type Your Name as Digital Signature Sign-Off
                </label>
                <p className="text-[11px] text-slate-400">
                  By entering your full name, you execute a legally binding digital acceptance of this Bsecure Solar commercial configuration.
                </p>
                <input
                  type="text"
                  value={signatureName}
                  onChange={(e) => setSignatureName(e.target.value)}
                  placeholder={lead.name}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-3 text-sm font-bold focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setActionType(null); setSubmissionError(""); }}
                  className="px-4 py-2 text-slate-500 hover:text-slate-700 text-xs font-bold uppercase transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-colors shadow flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? "Processing Approval..." : "Digitally Authorize & Trigger Project Deployment"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRejectSubmit} className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Reason for Declining
                </label>
                <p className="text-[11px] text-slate-400">
                  Provide constructive comments so our engineering and solar sizing team can customize a revised option suited to your requirements.
                </p>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="E.g. I want to upgrade to premium double-sided dual glass panels, or adjust target installation date..."
                  required
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-3 text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-brand-orange focus:outline-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setActionType(null); setSubmissionError(""); }}
                  className="px-4 py-2 text-slate-500 hover:text-slate-700 text-xs font-bold uppercase transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-colors shadow flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? "Submitting Rejection..." : "Submit Decline Decision"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
