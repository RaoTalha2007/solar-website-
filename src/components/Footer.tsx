import React from "react";
import { Phone, MapPin, Mail, ShieldCheck, Clock, Award } from "lucide-react";
import { WebsiteSettings } from "../types";

interface FooterProps {
  websiteSettings: WebsiteSettings | null;
}

export default function Footer({ websiteSettings }: FooterProps) {
  const companyName = websiteSettings?.companyName || "Bsecure Engineering";
  const contactPhone = websiteSettings?.contactPhone || "+92 370 0349043";
  const contactEmail = websiteSettings?.contactEmail || "info@bsecure.com.pk";
  const businessHours = websiteSettings?.businessHours || "Mon - Sat: 9:00 AM - 6:00 PM";
  const copyrightText = websiteSettings?.copyrightText || "© 2026 BSECURE ENGINEERING PRIVATE LTD. All rights reserved.";

  return (
    <footer id="contact-section" className="bg-brand-navy text-slate-300 pt-16 pb-8 border-t-4 border-brand-orange">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 pb-12 border-b border-slate-800">
          
          {/* Corporate Profile Column */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-brand-orange rounded-md text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight text-white">
                {companyName}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {websiteSettings?.seoDescription || "Pakistan's trusted partner in residential, industrial, and commercial solar energy solutions. High-efficiency systems, professional structural engineering, and reliable, milestone-based service delivery."}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Award className="w-5 h-5 text-brand-orange" />
              <span className="text-xs font-mono tracking-wider uppercase text-slate-400">
                Tier-1 Authorized Supply Partner
              </span>
            </div>
          </div>

          {/* Contact Directory Column */}
          <div className="flex flex-col gap-4">
            <h3 className="font-display font-semibold text-lg text-white border-l-2 border-brand-orange pl-3">
              Official Sales & Execution
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-slate-800 rounded text-brand-orange mt-0.5">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Muhammad SAMEER
                  </h4>
                  <p className="text-xs text-slate-400">
                    Sales & Site Execution Executive Manager
                  </p>
                  <a href={`tel:${contactPhone}`} className="text-sm font-semibold hover:text-brand-orange transition-colors">
                    {contactPhone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-slate-800 rounded text-brand-orange mt-0.5">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Syed Ehsan Naqvi
                  </h4>
                  <p className="text-xs text-slate-400">
                    Sales Department
                  </p>
                  <a href="tel:+923162959154" className="text-sm font-semibold hover:text-brand-orange transition-colors">
                    +92 316 2959154
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Location & Operations Column */}
          <div className="flex flex-col gap-4">
            <h3 className="font-display font-semibold text-lg text-white border-l-2 border-brand-orange pl-3">
              Headquarters Location
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-slate-800 rounded text-brand-orange mt-1">
                  <MapPin className="w-4 h-4 shrink-0" />
                </div>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Office No. 613, 6th Floor, Progressive Centre, Block-6, Main Shahrah-E-Faisal, PECHS, Karachi, Pakistan.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-slate-800 rounded text-brand-orange">
                  <Mail className="w-4 h-4" />
                </div>
                <a href={`mailto:${contactEmail}`} className="text-sm hover:text-brand-orange transition-colors">
                  {contactEmail}
                </a>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-slate-800 rounded text-brand-orange">
                  <Clock className="w-4 h-4" />
                </div>
                <p className="text-sm text-slate-400">
                  {businessHours}
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Status Bar */}
        <div className="border-t border-slate-800 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] font-mono tracking-wider text-slate-400">
          <div className="flex gap-4">
            <span>REG NO: <span className="text-brand-orange font-bold">{websiteSettings?.registrationNumber || "SEC-908124-B"}</span></span>
            <span>NTN: <span className="text-brand-orange font-bold">{websiteSettings?.taxNumber || "NTN-5901234-9"}</span></span>
          </div>
          <div className="flex flex-wrap gap-4 justify-center sm:justify-end">
            <span>Karachi HQ: 24.8607° N, 67.0011° E</span>
            <span>{copyrightText}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
