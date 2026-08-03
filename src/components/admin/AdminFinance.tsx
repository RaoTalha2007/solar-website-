import React, { useState, useEffect } from "react";
import { 
  Account, JournalEntry, JournalLine, Expense, FinanceDashboardSummary, AppUser,
  CustomerFinanceProfile, VendorFinanceProfile, CustomerLedgerEntry, VendorLedgerEntry,
  CustomerReceivable, VendorPayable, CreditApprovalRequest
} from "../../types";
import { 
  dbGetAccounts, dbCreateAccount, dbUpdateAccount, dbDeleteAccount,
  dbGetJournalEntries, dbCreateJournalEntry,
  dbGetExpenses, dbCreateExpense,
  dbGetFinanceDashboard,
  dbGetCustomerFinanceProfiles, dbGetVendorFinanceProfiles,
  dbGetCustomerLedger, dbGetVendorLedger,
  dbGetReceivables, dbGetPayables,
  dbCreateCustomerPayment, dbCreateVendorFinancePayment,
  dbUpdateCustomerCreditLimit, dbUpdateVendorCreditLimit,
  dbGetCreditApprovalRequests, dbCreateCreditApprovalRequest,
  dbProcessCreditApprovalRequest, dbGetAgingReport
} from "../../lib/supabase";
import { 
  Building2, CreditCard, DollarSign, FileCheck2, Filter, Plus, Search, 
  Trash2, TrendingDown, TrendingUp, Users, ArrowRight, Calendar, AlertCircle, 
  Check, X, ClipboardCheck, BookOpen, BarChart3, Receipt, Settings, Eye, RefreshCw
} from "lucide-react";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend, 
  BarChart, Bar, Cell 
} from "recharts";

export default function AdminFinance() {
  // Authentication & Session state
  const [currentUser] = useState<AppUser>(() => {
    const cached = localStorage.getItem("bsec_current_user");
    return cached ? JSON.parse(cached) : { username: "operator", role: "Manager" };
  });

  const role = currentUser.role;
  const isWritable = ["Owner", "Administrator", "Accounts"].includes(role);
  const isViewer = ["Viewer"].includes(role);

  // Sub-tabs state: dashboard | accounts | journals | expenses | customers | vendors | reports
  const [activeTab, setActiveTab] = useState<"dashboard" | "accounts" | "journals" | "expenses" | "customers" | "vendors" | "reports">("dashboard");

  // Datasets
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dashboard, setDashboard] = useState<FinanceDashboardSummary>({
    totalAssets: 0,
    totalLiabilities: 0,
    totalEquity: 0,
    revenue: 0,
    expenses: 0,
    netProfit: 0,
    cashBalance: 0,
    pendingPayments: 0,
    pendingReceivables: 0
  });

  // Customer & Vendor ERP datasets
  const [customerProfiles, setCustomerProfiles] = useState<CustomerFinanceProfile[]>([]);
  const [vendorProfiles, setVendorProfiles] = useState<VendorFinanceProfile[]>([]);
  const [receivables, setReceivables] = useState<CustomerReceivable[]>([]);
  const [payables, setVendorPayables] = useState<VendorPayable[]>([]);
  const [creditRequests, setCreditRequests] = useState<CreditApprovalRequest[]>([]);
  const [agingData, setAgingData] = useState<any>({ customersAging: [], vendorsAging: [] });

  // Sub-ledger selections & entries
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [selectedVendorId, setSelectedVendorId] = useState<string>("");
  const [customerLedgerEntries, setCustomerLedgerEntries] = useState<CustomerLedgerEntry[]>([]);
  const [vendorLedgerEntries, setVendorLedgerEntries] = useState<VendorLedgerEntry[]>([]);

  // Modals & search filters
  const [customerSearch, setCustomerSearch] = useState<string>("");
  const [vendorSearch, setVendorSearch] = useState<string>("");

  const [customerPaymentModal, setCustomerPaymentModal] = useState<boolean>(false);
  const [customerPaymentForm, setCustomerPaymentForm] = useState({
    customerId: "",
    amount: 0,
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMethod: "Bank Transfer",
    referenceNo: "",
    notes: "",
    invoiceId: ""
  });

  const [vendorPaymentModal, setVendorPaymentModal] = useState<boolean>(false);
  const [vendorPaymentForm, setVendorPaymentForm] = useState({
    vendorId: "",
    amount: 0,
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMethod: "Bank Transfer",
    referenceNo: "",
    notes: "",
    payableId: ""
  });

  const [creditRequestModal, setCreditRequestModal] = useState<boolean>(false);
  const [creditRequestForm, setCreditRequestForm] = useState({
    customerId: "",
    requestedLimit: 0,
    notes: ""
  });

  // UI state
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Searches & Filters
  const [accountSearch, setAccountSearch] = useState<string>("");
  const [accountTypeFilter, setAccountTypeFilter] = useState<string>("All");
  const [journalSearch, setJournalSearch] = useState<string>("");
  const [journalStatusFilter, setJournalStatusFilter] = useState<string>("All");
  const [expenseSearch, setExpenseSearch] = useState<string>("");
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>("All");

  // Modals
  const [accountModal, setAccountModal] = useState<boolean>(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [accountForm, setAccountForm] = useState({
    code: "",
    name: "",
    type: "Asset" as Account["type"],
    group: "",
    parentId: "",
    description: "",
    balance: 0
  });

  const [journalModal, setJournalModal] = useState<boolean>(false);
  const [selectedJournal, setSelectedJournal] = useState<JournalEntry | null>(null);
  const [journalForm, setJournalForm] = useState({
    date: new Date().toISOString().split("T")[0],
    reference: "",
    description: "",
    status: "Draft" as "Draft" | "Posted",
    lines: [
      { accountId: "", type: "Debit" as "Debit" | "Credit", amount: 0, description: "" },
      { accountId: "", type: "Credit" as "Debit" | "Credit", amount: 0, description: "" }
    ]
  });

  const [expenseModal, setExpenseModal] = useState<boolean>(false);
  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().split("T")[0],
    accountId: "", // Debited Expense account
    paymentAccountId: "", // Credited Bank/Cash account
    category: "Utilities",
    amount: 0,
    includeTax: false,
    paymentMethod: "Bank Transfer",
    referenceNo: "",
    status: "Paid" as "Paid" | "Pending",
    notes: ""
  });

  // Report Specific state
  const [selectedLedgerAccount, setSelectedLedgerAccount] = useState<string>("");
  const [ledgerPostings, setLedgerPostings] = useState<any[]>([]);
  const [ledgerStartBal, setLedgerStartBal] = useState<number>(0);

  // Load All Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [accList, jeList, expList, summary, cProfs, vProfs, recList, payList, crReqs, aging] = await Promise.all([
        dbGetAccounts(),
        dbGetJournalEntries(),
        dbGetExpenses(),
        dbGetFinanceDashboard(),
        dbGetCustomerFinanceProfiles(),
        dbGetVendorFinanceProfiles(),
        dbGetReceivables(),
        dbGetPayables(),
        dbGetCreditApprovalRequests(),
        dbGetAgingReport()
      ]);
      setAccounts(accList);
      setJournals(jeList);
      setExpenses(expList);
      setDashboard(summary);
      setCustomerProfiles(cProfs);
      setVendorProfiles(vProfs);
      setReceivables(recList);
      setVendorPayables(payList);
      setCreditRequests(crReqs);
      setAgingData(aging);

      if (accList.length > 0 && !selectedLedgerAccount) {
        setSelectedLedgerAccount(accList[0].id);
      }
      if (cProfs.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(cProfs[0].customerId);
      }
      if (vProfs.length > 0 && !selectedVendorId) {
        setSelectedVendorId(vProfs[0].vendorId);
      }
    } catch (err) {
      console.error("Error loading financial ERP data:", err);
      showToast("Error retrieving financial ledgers from server.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync active customer ledger
  useEffect(() => {
    if (!selectedCustomerId) return;
    const fetchCustLedger = async () => {
      try {
        const entries = await dbGetCustomerLedger(selectedCustomerId);
        setCustomerLedgerEntries(entries);
      } catch (err) {
        console.error("Error loading customer ledger:", err);
      }
    };
    fetchCustLedger();
  }, [selectedCustomerId]);

  // Sync active vendor ledger
  useEffect(() => {
    if (!selectedVendorId) return;
    const fetchVendLedger = async () => {
      try {
        const entries = await dbGetVendorLedger(selectedVendorId);
        setVendorLedgerEntries(entries);
      } catch (err) {
        console.error("Error loading vendor ledger:", err);
      }
    };
    fetchVendLedger();
  }, [selectedVendorId]);

  // Recalculate Ledger details when selected account or journals change
  useEffect(() => {
    if (!selectedLedgerAccount || accounts.length === 0) return;
    const account = accounts.find(a => a.id === selectedLedgerAccount);
    if (!account) return;

    // Filter posted journal lines involving this account
    const lines: any[] = [];
    journals.forEach(je => {
      if (je.status !== "Posted") return;
      je.lines.forEach(l => {
        if (l.accountId === selectedLedgerAccount) {
          lines.push({
            date: je.date,
            entryNo: je.entryNo,
            reference: je.reference,
            description: l.description || je.description,
            type: l.type,
            amount: l.amount
          });
        }
      });
    });

    // Sort postings by date chronologically
    lines.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Compute rolling balance based on account type
    const isDebitIncrease = ["Asset", "Expense"].includes(account.type);
    let running = 0; // Starting baseline before these postings
    
    // We can infer the baseline because: Live Balance = Baseline + Net Postings
    // Therefore: Baseline = Live Balance - Net Postings
    let netPostings = 0;
    lines.forEach(l => {
      if (l.type === "Debit") {
        netPostings += isDebitIncrease ? l.amount : -l.amount;
      } else {
        netPostings += isDebitIncrease ? -l.amount : l.amount;
      }
    });

    const baseline = account.balance - netPostings;
    setLedgerStartBal(baseline);

    let currentBal = baseline;
    const postingsWithBalance = lines.map(l => {
      if (l.type === "Debit") {
        currentBal += isDebitIncrease ? l.amount : -l.amount;
      } else {
        currentBal += isDebitIncrease ? -l.amount : l.amount;
      }
      return { ...l, balanceAfter: currentBal };
    });

    setLedgerPostings(postingsWithBalance);
  }, [selectedLedgerAccount, accounts, journals]);

  const showToast = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  // Customer Payment Submit
  const handleCustomerPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!customerPaymentForm.customerId || !customerPaymentForm.amount || customerPaymentForm.amount <= 0) {
      return showToast("Please select a customer and specify a positive payment amount.", "error");
    }

    setActionLoading(true);
    try {
      const result = await dbCreateCustomerPayment(customerPaymentForm);
      if (result && (result as any).error) {
        showToast((result as any).error, "error");
      } else {
        showToast(`Successfully registered customer receipt of PKR ${customerPaymentForm.amount.toLocaleString()}. GL double-entry journals posted automatically.`, "success");
        setCustomerPaymentModal(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to process customer receipt.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Vendor Payment Submit
  const handleVendorPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!vendorPaymentForm.vendorId || !vendorPaymentForm.amount || vendorPaymentForm.amount <= 0) {
      return showToast("Please select a vendor and specify a positive payment amount.", "error");
    }

    setActionLoading(true);
    try {
      const result = await dbCreateVendorFinancePayment(vendorPaymentForm);
      if (result && (result as any).error) {
        showToast((result as any).error, "error");
      } else {
        showToast(`Successfully disbursed vendor payment of PKR ${vendorPaymentForm.amount.toLocaleString()}. GL double-entry journals posted automatically.`, "success");
        setVendorPaymentModal(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to process vendor payment.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Credit Limit Request Submit
  const handleCreditRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!creditRequestForm.customerId || !creditRequestForm.requestedLimit || creditRequestForm.requestedLimit <= 0) {
      return showToast("Please select a customer and enter a valid positive credit limit.", "error");
    }

    setActionLoading(true);
    try {
      const result = await dbCreateCreditApprovalRequest(creditRequestForm);
      if (result && (result as any).error) {
        showToast((result as any).error, "error");
      } else {
        showToast(`Successfully logged credit limit adjustment request for review.`, "success");
        setCreditRequestModal(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to log credit request.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Process Credit Request (Approve/Reject)
  const handleProcessCreditRequest = async (requestId: string, action: "approve" | "reject") => {
    if (isViewer) return;
    if (!window.confirm(`Are you sure you want to ${action} this credit approval request?`)) return;

    setActionLoading(true);
    try {
      const dbAction: "Approve" | "Reject" = action === "approve" ? "Approve" : "Reject";
      const result = await dbProcessCreditApprovalRequest(requestId, dbAction);
      if (result && (result as any).error) {
        showToast((result as any).error, "error");
      } else {
        showToast(`Credit limit request has been successfully ${action}d.`, "success");
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to process credit request action.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Create or Update Account
  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!accountForm.code || !accountForm.name || !accountForm.group) {
      return showToast("Please fill all required account fields.", "error");
    }

    setActionLoading(true);
    try {
      if (selectedAccount) {
        // Update Account
        const updated = await dbUpdateAccount(selectedAccount.id, {
          name: accountForm.name,
          group: accountForm.group,
          description: accountForm.description,
          status: "Active"
        });
        if (updated && (updated as any).error) {
          showToast((updated as any).error, "error");
        } else {
          showToast(`Successfully updated account ${accountForm.code}.`, "success");
          setAccountModal(false);
          loadData();
        }
      } else {
        // Create Account
        const created = await dbCreateAccount(accountForm);
        if (created && (created as any).error) {
          showToast((created as any).error, "error");
        } else {
          showToast(`Successfully created General Ledger Account ${accountForm.code}.`, "success");
          setAccountModal(false);
          loadData();
        }
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to process ledger account.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Account
  const handleDeleteAccount = async (id: string, code: string) => {
    if (isViewer) return;
    if (!window.confirm(`Are you absolutely sure you want to delete account ${code}?`)) return;

    setActionLoading(true);
    try {
      const success = await dbDeleteAccount(id);
      if (success) {
        showToast(`Account ${code} has been successfully deleted.`, "success");
        loadData();
      } else {
        showToast("Cannot delete account. Check if it is a core account or has posted transaction history.", "error");
      }
    } catch {
      showToast("Error executing deletion command.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Create Journal Entry
  const handleJournalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!journalForm.date || !journalForm.description) {
      return showToast("Please fill in the date and description.", "error");
    }

    // Live validation
    let totalDebit = 0;
    let totalCredit = 0;
    for (const line of journalForm.lines) {
      if (!line.accountId || !line.amount || line.amount <= 0) {
        return showToast("Each entry line must contain an account and a positive amount.", "error");
      }
      if (line.type === "Debit") totalDebit += Number(line.amount);
      else totalCredit += Number(line.amount);
    }

    if (Math.abs(totalDebit - totalCredit) > 0.05) {
      return showToast(`Double entry imbalance! Debit (PKR ${totalDebit}) must match Credit (PKR ${totalCredit}).`, "error");
    }

    setActionLoading(true);
    try {
      const created = await dbCreateJournalEntry(journalForm as any);
      if (created && (created as any).error) {
        showToast((created as any).error, "error");
      } else {
        showToast(`Successfully recorded journal voucher ${created.entryNo}.`, "success");
        setJournalModal(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to save journal voucher.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Create Corporate Expense
  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!expenseForm.accountId || !expenseForm.paymentAccountId || !expenseForm.amount) {
      return showToast("Please specify the category, expense account, source account, and amount.", "error");
    }

    setActionLoading(true);
    try {
      const created = await dbCreateExpense(expenseForm);
      if (created && (created as any).error) {
        showToast((created as any).error, "error");
      } else {
        showToast(`Registered Expense ${created.expenseNo} and posted double-entry ledger voucher.`, "success");
        setExpenseModal(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to log expense.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Helper to open Account Modal
  const openAccountModal = (account: Account | null = null) => {
    if (isViewer) return;
    setSelectedAccount(account);
    if (account) {
      setAccountForm({
        code: account.code,
        name: account.name,
        type: account.type,
        group: account.group,
        parentId: account.parentId || "",
        description: account.description,
        balance: account.balance
      });
    } else {
      setAccountForm({
        code: "",
        name: "",
        type: "Asset",
        group: "",
        parentId: "",
        description: "",
        balance: 0
      });
    }
    setAccountModal(true);
  };

  // Helper to open Journal modal
  const openJournalModal = () => {
    if (isViewer) return;
    setJournalForm({
      date: new Date().toISOString().split("T")[0],
      reference: "",
      description: "",
      status: "Posted", // default post immediately
      lines: [
        { accountId: "", type: "Debit", amount: 0, description: "" },
        { accountId: "", type: "Credit", amount: 0, description: "" }
      ]
    });
    setJournalModal(true);
  };

  const addJournalLine = () => {
    setJournalForm({
      ...journalForm,
      lines: [...journalForm.lines, { accountId: "", type: "Debit", amount: 0, description: "" }]
    });
  };

  const removeJournalLine = (index: number) => {
    if (journalForm.lines.length <= 2) return;
    const nextLines = [...journalForm.lines];
    nextLines.splice(index, 1);
    setJournalForm({ ...journalForm, lines: nextLines });
  };

  const updateJournalLine = (index: number, field: string, val: any) => {
    const nextLines = [...journalForm.lines];
    nextLines[index] = { ...nextLines[index], [field]: val };
    setJournalForm({ ...journalForm, lines: nextLines });
  };

  // Search/Filters calculations
  const filteredAccounts = accounts.filter(a => {
    const matchesSearch = a.code.includes(accountSearch) || a.name.toLowerCase().includes(accountSearch.toLowerCase()) || a.group.toLowerCase().includes(accountSearch.toLowerCase());
    const matchesType = accountTypeFilter === "All" || a.type === accountTypeFilter;
    return matchesSearch && matchesType;
  });

  const filteredJournals = journals.filter(j => {
    const matchesSearch = j.entryNo.includes(journalSearch) || j.description.toLowerCase().includes(journalSearch.toLowerCase()) || j.reference.toLowerCase().includes(journalSearch.toLowerCase());
    const matchesStatus = journalStatusFilter === "All" || j.status === journalStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredExpenses = expenses.filter(e => {
    const matchesSearch = e.expenseNo.includes(expenseSearch) || e.notes?.toLowerCase().includes(expenseSearch.toLowerCase()) || e.referenceNo?.toLowerCase().includes(expenseSearch.toLowerCase());
    const matchesCat = expenseCategoryFilter === "All" || e.category === expenseCategoryFilter;
    return matchesSearch && matchesCat;
  });

  // Dynamic Chart calculations: Net Profit trend or Assets/Liabilities comparison
  const chartData = [
    { name: "Opening Balances", Revenue: 0, Expenses: 0, Balance: 10000000 },
    { name: "JE-001 (Equity Contrib)", Revenue: 0, Expenses: 0, Balance: 10000000 },
    { name: "JE-002 (Inventory Setup)", Revenue: 0, Expenses: 0, Balance: 10000000 },
    ...expenses.map((e, index) => ({
      name: e.expenseNo,
      Revenue: 0,
      Expenses: e.totalAmount,
      Balance: 10000000 - e.totalAmount
    })).reverse()
  ];

  // Live P&L Statement calculations
  const revenues = accounts.filter(a => a.type === "Revenue");
  const directExpenses = accounts.filter(a => a.type === "Expense" && a.group === "Direct Costs");
  const indirectExpenses = accounts.filter(a => a.type === "Expense" && a.group !== "Direct Costs");

  const totalRev = revenues.reduce((sum, a) => sum + a.balance, 0);
  const totalDirectCost = directExpenses.reduce((sum, a) => sum + a.balance, 0);
  const totalIndirectCost = indirectExpenses.reduce((sum, a) => sum + a.balance, 0);
  const grossProfit = totalRev - totalDirectCost;
  const netOperatingProfit = grossProfit - totalIndirectCost;

  // Trial Balance checks
  let totalDebitsSum = 0;
  let totalCreditsSum = 0;

  const trialBalanceRows = accounts.map(a => {
    const isDebitType = ["Asset", "Expense"].includes(a.type);
    const amount = Number(a.balance || 0);
    const debit = isDebitType ? amount : 0;
    const credit = !isDebitType ? amount : 0;
    totalDebitsSum += debit;
    totalCreditsSum += credit;
    return { ...a, debit, credit };
  });

  return (
    <div className="space-y-6">
      {/* Toast Alert Panel */}
      {message && (
        <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg transition-all border ${
          message.type === "success" 
            ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
            : "bg-rose-50 border-rose-200 text-rose-800"
        }`}>
          {message.type === "success" ? <Check className="h-5 w-5 text-emerald-500" /> : <AlertCircle className="h-5 w-5 text-rose-500" />}
          <span className="text-sm font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="ml-3 text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header and Sub-Navigation bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Building2 className="h-7 w-7 text-indigo-600" />
            Enterprise Finance ERP
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Double-Entry Accounting System, Immutable Ledgers, and Real-Time Profitability Diagnostics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={loadData}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title="Refresh Financial Database"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          {isWritable && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setExpenseForm({
                    date: new Date().toISOString().split("T")[0],
                    accountId: "",
                    paymentAccountId: "",
                    category: "Utilities",
                    amount: 0,
                    includeTax: false,
                    paymentMethod: "Bank Transfer",
                    referenceNo: "",
                    status: "Paid",
                    notes: ""
                  });
                  setExpenseModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <Receipt className="h-4 w-4" />
                Record Expense
              </button>

              <button
                onClick={openJournalModal}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Post Journal Entry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex border-b border-slate-200 overflow-x-auto whitespace-nowrap scrollbar-hide">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "dashboard" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Finance Dashboard
        </button>
        <button
          onClick={() => setActiveTab("accounts")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "accounts" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Chart of Accounts (COA)
        </button>
        <button
          onClick={() => setActiveTab("journals")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "journals" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          General Ledger Journals
        </button>
        <button
          onClick={() => setActiveTab("expenses")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "expenses" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <Receipt className="h-4 w-4" />
          Corporate Expenses
        </button>
        <button
          onClick={() => setActiveTab("customers")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "customers" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <Users className="h-4 w-4" />
          Customer Ledger (AR)
        </button>
        <button
          onClick={() => setActiveTab("vendors")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "vendors" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Vendor Ledger (AP)
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`border-b-2 py-4 px-6 text-sm font-medium flex items-center gap-2 ${
            activeTab === "reports" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <FileCheck2 className="h-4 w-4" />
          Financial Statements
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent align-[-0.125em]" />
          <p className="mt-4 text-sm text-slate-500 font-semibold">Running database ledger diagnostics...</p>
        </div>
      ) : (
        <>
          {/* DASHBOARD PANEL */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Asset Base</span>
                    <TrendingUp className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold tracking-tight text-slate-900">PKR {dashboard.totalAssets.toLocaleString()}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-indigo-600 font-medium">Auto-balanced Double Ledger</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Liabilities</span>
                    <TrendingDown className="h-5 w-5 text-rose-500" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono">PKR {dashboard.totalLiabilities.toLocaleString()}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-rose-500 font-medium">Outstanding Accounts Payable</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Operating Net Profit</span>
                    <DollarSign className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className={`text-2xl font-bold tracking-tight ${dashboard.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      PKR {dashboard.netProfit.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-emerald-600 font-medium">Revenues minus Expenses</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Live Liquid Cash</span>
                    <CreditCard className="h-5 w-5 text-blue-500" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold tracking-tight text-slate-900">PKR {dashboard.cashBalance.toLocaleString()}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-blue-600 font-medium">Cash drawer & Bank accounts</p>
                </div>
              </div>

              {/* Sub-kpis panel */}
              <div className="grid gap-5 md:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <span className="text-xs font-medium text-slate-500">Liquidity (Working Capital Ratio)</span>
                  <p className="text-lg font-bold text-slate-900 mt-1">
                    {(dashboard.totalLiabilities > 0 ? (dashboard.totalAssets / dashboard.totalLiabilities).toFixed(2) : "N/A")}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Asset-to-Liability security ratio.</p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <span className="text-xs font-medium text-slate-500">Outstanding Purchase Liability</span>
                  <p className="text-lg font-bold text-slate-900 mt-1">PKR {dashboard.pendingPayments.toLocaleString()}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Accounts payable due to suppliers.</p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <span className="text-xs font-medium text-slate-500">Pending Project Receivables</span>
                  <p className="text-lg font-bold text-slate-900 mt-1">PKR {dashboard.pendingReceivables.toLocaleString()}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Awaiting billing against surveys/installations.</p>
                </div>
              </div>

              {/* Visualizations chart */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-indigo-600" />
                  Cumulative Ledger Cashflow & Corporate Expenditure Trend
                </h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorBal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip formatter={(value) => `PKR ${Number(value).toLocaleString()}`} />
                      <Legend />
                      <Area type="monotone" dataKey="Balance" stroke="#6366f1" fillOpacity={1} fill="url(#colorBal)" name="Firm Capital Reserves" />
                      <Area type="monotone" dataKey="Expenses" stroke="#ef4444" fillOpacity={0.1} fill="#ef4444" name="Corporate Expense Disbursements" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* CHART OF ACCOUNTS PANEL */}
          {activeTab === "accounts" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center gap-3 max-w-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search COA by code, name, or group..."
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={accountTypeFilter}
                      onChange={(e) => setAccountTypeFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="All">All Types</option>
                      <option value="Asset">Assets</option>
                      <option value="Liability">Liabilities</option>
                      <option value="Equity">Equity</option>
                      <option value="Revenue">Revenues</option>
                      <option value="Expense">Expenses</option>
                    </select>
                  </div>
                </div>

                {isWritable && (
                  <button
                    onClick={() => openAccountModal()}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <Plus className="h-4 w-4" />
                    Add Ledger Account
                  </button>
                )}
              </div>

              {/* Table List of COA */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Code</th>
                      <th className="py-3.5 px-4">Account Name</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Group Category</th>
                      <th className="py-3.5 px-4 text-right">Balance</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      {isWritable && <th className="py-3.5 px-4 text-center">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                    {filteredAccounts.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No general ledger accounts matching criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredAccounts.map((acc) => {
                        const isSystemAcc = ["acc-1100", "acc-1200", "acc-1300", "acc-1400", "acc-2100", "acc-2200", "acc-3100", "acc-3200"].includes(acc.id);
                        return (
                          <tr key={acc.id} className={`hover:bg-slate-50 transition ${acc.parentId ? "bg-slate-50/40" : ""}`}>
                            <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                              {acc.parentId && <span className="text-slate-400 mr-2">↳</span>}
                              {acc.code}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-900">{acc.name}</td>
                            <td className="py-3.5 px-4">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                acc.type === "Asset" ? "bg-blue-50 text-blue-700" :
                                acc.type === "Liability" ? "bg-rose-50 text-rose-700" :
                                acc.type === "Equity" ? "bg-purple-50 text-purple-700" :
                                acc.type === "Revenue" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                              }`}>
                                {acc.type}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">{acc.group}</td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-950">
                              PKR {acc.balance.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-700`}>
                                {acc.status}
                              </span>
                            </td>
                            {isWritable && (
                              <td className="py-3.5 px-4 text-center">
                                <div className="inline-flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => openAccountModal(acc)}
                                    className="rounded p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600"
                                    title="Edit General Ledger Account Parameters"
                                  >
                                    <Settings className="h-4 w-4" />
                                  </button>
                                  
                                  {!isSystemAcc && (
                                    <button
                                      onClick={() => handleDeleteAccount(acc.id, acc.code)}
                                      className="rounded p-1 hover:bg-slate-100 text-slate-400 hover:text-rose-600"
                                      title="Delete Account permanently"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* JOURNALS PANEL */}
          {activeTab === "journals" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center gap-3 max-w-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search vouchers by JE#, reference..."
                      value={journalSearch}
                      onChange={(e) => setJournalSearch(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={journalStatusFilter}
                      onChange={(e) => setJournalStatusFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Posted">Posted</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Table List of Journal Vouchers */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Voucher No</th>
                      <th className="py-3.5 px-4">Reference</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4 text-right">Debit Balance Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                    {filteredJournals.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No General Ledger journal vouchers logged.
                        </td>
                      </tr>
                    ) : (
                      filteredJournals.map((je) => {
                        const totalDebit = je.lines
                          .filter(l => l.type === "Debit")
                          .reduce((sum, l) => sum + l.amount, 0);

                        return (
                          <tr key={je.id} className="hover:bg-slate-50 transition">
                            <td className="py-3.5 px-4 font-mono">{je.date}</td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">{je.entryNo}</td>
                            <td className="py-3.5 px-4 font-mono text-slate-500">{je.reference || "N/A"}</td>
                            <td className="py-3.5 px-4 max-w-xs truncate">{je.description}</td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-950">
                              PKR {totalDebit.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                je.status === "Posted" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"
                              }`}>
                                {je.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => setSelectedJournal(je)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EXPENSES PANEL */}
          {activeTab === "expenses" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center gap-3 max-w-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search expense bills..."
                      value={expenseSearch}
                      onChange={(e) => setExpenseSearch(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={expenseCategoryFilter}
                      onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="All">All Categories</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Rent">Rent</option>
                      <option value="Salaries">Salaries</option>
                      <option value="Supplies">Supplies</option>
                      <option value="Misc">Misc</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Expense Ledger table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Expense No</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Expense Account</th>
                      <th className="py-3.5 px-4">Paid From</th>
                      <th className="py-3.5 px-4 text-right">Tax (18%)</th>
                      <th className="py-3.5 px-4 text-right">Total Amount</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-slate-400">
                          No corporate expenditures recorded.
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-slate-50 transition">
                          <td className="py-3.5 px-4 font-mono">{exp.date}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">{exp.expenseNo}</td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">
                              {exp.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-indigo-700">{exp.accountName}</td>
                          <td className="py-3.5 px-4 font-mono text-slate-500">{exp.paymentAccountName}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-400">
                            PKR {exp.taxAmount.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-950">
                            PKR {exp.totalAmount.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                              <Check className="h-3 w-3 text-emerald-600" />
                              {exp.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CUSTOMERS PANEL */}
          {activeTab === "customers" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center gap-3 max-w-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search customers by name..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {isWritable && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setCreditRequestForm({ customerId: "", requestedLimit: 0, notes: "" });
                        setCreditRequestModal(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                    >
                      <Settings className="h-4 w-4 text-slate-500" />
                      Request Credit Change
                    </button>

                    <button
                      onClick={() => {
                        setCustomerPaymentForm({
                          customerId: "",
                          amount: 0,
                          paymentDate: new Date().toISOString().split("T")[0],
                          paymentMethod: "Bank Transfer",
                          referenceNo: "",
                          notes: "",
                          invoiceId: ""
                        });
                        setCustomerPaymentModal(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                    >
                      <Plus className="h-4 w-4" />
                      Receive Payment
                    </button>
                  </div>
                )}
              </div>

              {/* Profiles Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Users className="h-4 w-4 text-indigo-600" />
                    Customer Financial Accounts
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Customer Name</th>
                        <th className="py-3 px-4 text-right">Outstanding Balance</th>
                        <th className="py-3 px-4 text-right">Credit Limit</th>
                        <th className="py-3 px-4 text-right">Available Credit</th>
                        <th className="py-3 px-4 text-center">Credit Status</th>
                        <th className="py-3 px-4">Payment Terms</th>
                        <th className="py-3 px-4 text-center">Statements</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {customerProfiles.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-400 font-semibold">
                            No customer financial profiles synchronized.
                          </td>
                        </tr>
                      ) : (
                        customerProfiles
                          .filter(p => p.customerName.toLowerCase().includes(customerSearch.toLowerCase()))
                          .map(p => (
                            <tr key={p.customerId} className="hover:bg-slate-50 transition">
                              <td className="py-3 px-4 font-semibold text-slate-900">{p.customerName}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-950">
                                PKR {p.outstandingBalance.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-slate-600">
                                PKR {p.creditLimit.toLocaleString()}
                              </td>
                              <td className={`py-3 px-4 text-right font-mono font-semibold ${p.availableCredit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                PKR {p.availableCredit.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                  p.creditStatus === "Active" ? "bg-emerald-50 text-emerald-700" :
                                  p.creditStatus === "Hold" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                                }`}>
                                  {p.creditStatus}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-slate-500">{p.paymentTerms}</td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => setSelectedCustomerId(p.customerId)}
                                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                                    selectedCustomerId === p.customerId ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  Select Ledger
                                </button>
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Receivables List & Credit Hold approvals Grid */}
              <div className="grid gap-6 md:grid-cols-3">
                {/* Receivables Column */}
                <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex justify-between items-center">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-indigo-600" />
                      Outstanding Receivables (Invoices)
                    </h3>
                  </div>
                  <div className="overflow-x-auto flex-1 max-h-96">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50 font-semibold text-slate-500">
                          <th className="py-2.5 px-4">Invoice Ref</th>
                          <th className="py-2.5 px-4">Customer</th>
                          <th className="py-2.5 px-4 text-right">Total</th>
                          <th className="py-2.5 px-4 text-right">Balance</th>
                          <th className="py-2.5 px-4 text-center">Status</th>
                          <th className="py-2.5 px-4 text-center">Overdue Days</th>
                          <th className="py-2.5 px-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {receivables.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-6 text-center text-slate-400 font-semibold">
                              No outstanding receivables found.
                            </td>
                          </tr>
                        ) : (
                          receivables.map(r => {
                            const isOverdue = r.status !== "Paid" && new Date(r.dueDate).getTime() < Date.now();
                            const diff = Date.now() - new Date(r.dueDate).getTime();
                            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                            return (
                              <tr key={r.id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{r.invoiceNo}</td>
                                <td className="py-2.5 px-4 font-semibold text-slate-900">{r.customerName}</td>
                                <td className="py-2.5 px-4 text-right font-mono">PKR {r.totalAmount.toLocaleString()}</td>
                                <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">PKR {r.balanceDue.toLocaleString()}</td>
                                <td className="py-2.5 px-4 text-center">
                                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    r.status === "Paid" ? "bg-emerald-50 text-emerald-700" :
                                    r.status === "Overdue" || isOverdue ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                                  }`}>
                                    {r.status}
                                  </span>
                                </td>
                                <td className={`py-2.5 px-4 text-center font-bold ${isOverdue ? "text-rose-600" : "text-slate-400"}`}>
                                  {isOverdue ? `${days} Days` : "0"}
                                </td>
                                <td className="py-2.5 px-4 text-center">
                                  {r.balanceDue > 0 && isWritable && (
                                    <button
                                      onClick={() => {
                                        setCustomerPaymentForm({
                                          customerId: r.customerId,
                                          amount: r.balanceDue,
                                          paymentDate: new Date().toISOString().split("T")[0],
                                          paymentMethod: "Bank Transfer",
                                          referenceNo: r.invoiceNo,
                                          notes: `Payment for invoice ${r.invoiceNo}`,
                                          invoiceId: r.id
                                        });
                                        setCustomerPaymentModal(true);
                                      }}
                                      className="inline-flex items-center gap-1 rounded bg-indigo-50 border border-indigo-200 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                                    >
                                      Receive
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Credit Approvals Review Column */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4 text-indigo-600" />
                      Credit Reviews
                    </h3>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto max-h-96 space-y-3">
                    {creditRequests.filter(req => req.status === "Pending").length === 0 ? (
                      <p className="text-center py-10 text-xs text-slate-400 font-semibold">No pending credit approval requests.</p>
                    ) : (
                      creditRequests
                        .filter(req => req.status === "Pending")
                        .map(req => (
                          <div key={req.id} className="p-3 border border-slate-200 rounded-lg space-y-2 text-xs bg-slate-50">
                            <div className="flex justify-between font-bold">
                              <span className="text-slate-900">{req.customerName}</span>
                              <span className="text-indigo-600">PKR {req.requestedLimit.toLocaleString()}</span>
                            </div>
                            <p className="text-slate-500 italic">"{req.notes}"</p>
                            <div className="flex justify-between items-center text-[10px] text-slate-400">
                              <span>Date: {req.requestDate}</span>
                              <span>By: {req.requestedBy}</span>
                            </div>
                            {["Owner", "Administrator", "Accounts"].includes(role) && (
                              <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
                                <button
                                  onClick={() => handleProcessCreditRequest(req.id, "reject")}
                                  className="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100"
                                >
                                  Reject
                                </button>
                                <button
                                  onClick={() => handleProcessCreditRequest(req.id, "approve")}
                                  className="px-2 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100"
                                >
                                  Approve
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>

              {/* Selected Customer Statement sub-ledger */}
              {selectedCustomerId && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-indigo-600" />
                        Customer sub-ledger statement: <span className="text-indigo-700 font-extrabold">{customerProfiles.find(p => p.customerId === selectedCustomerId)?.customerName || selectedCustomerId}</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Chronological record of billings, cash receipt collections, and aging outstanding balances.</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50 font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Voucher / Invoice No</th>
                          <th className="py-3 px-4">Reference</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4 text-right">Debit (Billing)</th>
                          <th className="py-3 px-4 text-right">Credit (Receipts)</th>
                          <th className="py-3 px-4 text-right">Running Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                        {customerLedgerEntries.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-slate-400 font-semibold">
                              No statement entries recorded for this customer.
                            </td>
                          </tr>
                        ) : (
                          customerLedgerEntries.map((ent, idx) => {
                            const isDebit = ent.debit !== undefined ? ent.debit > 0 : (ent.type === "Invoice" || ent.type === "Opening Balance" || (ent as any).type === "Debit");
                            const isCredit = ent.credit !== undefined ? ent.credit > 0 : (ent.type === "Payment" || (ent as any).type === "Credit");
                            const dVal = ent.debit !== undefined ? ent.debit : (isDebit ? (ent as any).amount : 0);
                            const cVal = ent.credit !== undefined ? ent.credit : (isCredit ? (ent as any).amount : 0);
                            const runBal = ent.runningBalance !== undefined ? ent.runningBalance : ((ent as any).balanceAfter ?? 0);
                            
                            return (
                              <tr key={ent.id || idx} className="hover:bg-slate-50 font-mono">
                                <td className="py-3 px-4">{ent.date}</td>
                                <td className="py-3 px-4 font-bold text-slate-900">{ent.referenceNo || (ent as any).entryNo || "-"}</td>
                                <td className="py-3 px-4 text-slate-500">{(ent as any).reference || ent.type || "-"}</td>
                                <td className="py-3 px-4 font-sans text-slate-700 font-semibold">{ent.description}</td>
                                <td className="py-3 px-4 text-right font-bold text-rose-600">
                                  {dVal > 0 ? `PKR ${dVal.toLocaleString()}` : "-"}
                                </td>
                                <td className="py-3 px-4 text-right font-bold text-emerald-600">
                                  {cVal > 0 ? `PKR ${cVal.toLocaleString()}` : "-"}
                                </td>
                                <td className="py-3 px-4 text-right font-extrabold text-slate-950">
                                  PKR {runBal.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VENDORS PANEL */}
          {activeTab === "vendors" && (
            <div className="space-y-6">
              {/* Toolbar */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 items-center gap-3 max-w-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search vendors by name..."
                      value={vendorSearch}
                      onChange={(e) => setVendorSearch(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {isWritable && (
                  <button
                    onClick={() => {
                      setVendorPaymentForm({
                        vendorId: "",
                        amount: 0,
                        paymentDate: new Date().toISOString().split("T")[0],
                        paymentMethod: "Bank Transfer",
                        referenceNo: "",
                        notes: "",
                        payableId: ""
                      });
                      setVendorPaymentModal(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 focus:outline-none"
                  >
                    <Plus className="h-4 w-4" />
                    Disburse Vendor Payment
                  </button>
                )}
              </div>

              {/* Profiles Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-emerald-600" />
                    Vendor Financial Accounts
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Vendor / Supplier Name</th>
                        <th className="py-3 px-4 text-right">Outstanding Accounts Payable</th>
                        <th className="py-3 px-4 text-right">Total Purchases</th>
                        <th className="py-3 px-4 text-right">Total Payments Made</th>
                        <th className="py-3 px-4 text-center">Quality Rating</th>
                        <th className="py-3 px-4 text-center">Statements</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {vendorProfiles.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400 font-semibold">
                            No supplier financial profiles synchronized.
                          </td>
                        </tr>
                      ) : (
                        vendorProfiles
                          .filter(p => p.vendorName.toLowerCase().includes(vendorSearch.toLowerCase()))
                          .map(p => (
                            <tr key={p.vendorId} className="hover:bg-slate-50 transition">
                              <td className="py-3 px-4 font-semibold text-slate-900">{p.vendorName}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                                PKR {p.outstandingBalance.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-slate-600">
                                PKR {p.totalPurchases.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-emerald-600">
                                PKR {p.paymentsMade.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                  {p.rating} / 5
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => setSelectedVendorId(p.vendorId)}
                                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                                    selectedVendorId === p.vendorId ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  Select Ledger
                                </button>
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payables (AP) List */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-emerald-600" />
                    Supplier Outstanding Payables (Bills)
                  </h3>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/50 font-semibold text-slate-500">
                        <th className="py-2.5 px-4">Payable Bill Ref</th>
                        <th className="py-2.5 px-4">Supplier</th>
                        <th className="py-2.5 px-4 text-right">Total Billing</th>
                        <th className="py-2.5 px-4 text-right">Remaining Balance</th>
                        <th className="py-2.5 px-4 text-center">Due Date</th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4 text-center">Disburse Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      {payables.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400 font-semibold">
                            No outstanding accounts payable found.
                          </td>
                        </tr>
                      ) : (
                        payables.map(p => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{p.payableNo}</td>
                            <td className="py-2.5 px-4 font-semibold text-slate-900">{p.vendorName}</td>
                            <td className="py-2.5 px-4 text-right font-mono">PKR {p.totalAmount.toLocaleString()}</td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-600">PKR {p.balanceDue.toLocaleString()}</td>
                            <td className="py-2.5 px-4 text-center font-mono">{p.dueDate}</td>
                            <td className="py-2.5 px-4 text-center">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                p.status === "Paid" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                              }`}>
                                {p.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              {p.balanceDue > 0 && isWritable && (
                                <button
                                  onClick={() => {
                                    setVendorPaymentForm({
                                      vendorId: p.vendorId,
                                      amount: p.balanceDue,
                                      paymentDate: new Date().toISOString().split("T")[0],
                                      paymentMethod: "Bank Transfer",
                                      referenceNo: p.payableNo,
                                      notes: `Payment for payable bill ${p.payableNo}`,
                                      payableId: p.id
                                    });
                                    setVendorPaymentModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  Pay Supplier
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Selected Vendor Statement sub-ledger */}
              {selectedVendorId && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-emerald-600" />
                        Vendor sub-ledger statement: <span className="text-emerald-700 font-extrabold">{vendorProfiles.find(p => p.vendorId === selectedVendorId)?.vendorName || selectedVendorId}</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Chronological record of supplier billings, corporate disbursements, and outstanding liability balances.</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50 font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Voucher / Bill No</th>
                          <th className="py-3 px-4">Reference</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4 text-right">Debit (Disbursals)</th>
                          <th className="py-3 px-4 text-right">Credit (Supplier Bills)</th>
                          <th className="py-3 px-4 text-right">Running Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                        {vendorLedgerEntries.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-slate-400 font-semibold">
                              No statement entries recorded for this vendor.
                            </td>
                          </tr>
                        ) : (
                          vendorLedgerEntries.map((ent, idx) => {
                            const isDebit = ent.debit !== undefined ? ent.debit > 0 : (ent.type === "Payment" || (ent as any).type === "Debit");
                            const isCredit = ent.credit !== undefined ? ent.credit > 0 : (ent.type === "Purchase Bill" || ent.type === "Opening Balance" || (ent as any).type === "Credit");
                            const dVal = ent.debit !== undefined ? ent.debit : (isDebit ? (ent as any).amount : 0);
                            const cVal = ent.credit !== undefined ? ent.credit : (isCredit ? (ent as any).amount : 0);
                            const runBal = ent.runningBalance !== undefined ? ent.runningBalance : ((ent as any).balanceAfter ?? 0);

                            return (
                              <tr key={ent.id || idx} className="hover:bg-slate-50 font-mono">
                                <td className="py-3 px-4">{ent.date}</td>
                                <td className="py-3 px-4 font-bold text-slate-900">{ent.referenceNo || (ent as any).entryNo || "-"}</td>
                                <td className="py-3 px-4 text-slate-500">{(ent as any).reference || ent.type || "-"}</td>
                                <td className="py-3 px-4 font-sans text-slate-700 font-semibold">{ent.description}</td>
                                <td className="py-3 px-4 text-right font-bold text-emerald-600">
                                  {dVal > 0 ? `PKR ${dVal.toLocaleString()}` : "-"}
                                </td>
                                <td className="py-3 px-4 text-right font-bold text-rose-600">
                                  {cVal > 0 ? `PKR ${cVal.toLocaleString()}` : "-"}
                                </td>
                                <td className="py-3 px-4 text-right font-extrabold text-slate-950">
                                  PKR {runBal.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* REPORTS PANEL */}
          {activeTab === "reports" && (
            <div className="space-y-8">
              {/* Sub-panels switcher */}
              <div className="grid gap-6 md:grid-cols-2">
                {/* 1. Trial Balance Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileCheck2 className="h-5 w-5 text-indigo-600" />
                      Firm Trial Balance
                    </h3>
                    <span className="text-xs text-slate-400">Live Double-Entry Verify</span>
                  </div>

                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {trialBalanceRows.map(row => (
                      <div key={row.id} className="flex justify-between text-sm py-1 border-b border-slate-50">
                        <span className="font-mono text-slate-500 w-16">{row.code}</span>
                        <span className="font-medium text-slate-800 flex-1 truncate">{row.name}</span>
                        <div className="flex gap-4 font-mono">
                          <span className="w-24 text-right text-slate-950 font-bold">
                            {row.debit > 0 ? `PKR ${row.debit.toLocaleString()}` : "-"}
                          </span>
                          <span className="w-24 text-right text-indigo-600 font-bold">
                            {row.credit > 0 ? `PKR ${row.credit.toLocaleString()}` : "-"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between text-sm font-bold border-t-2 border-slate-300 pt-4 mt-4 bg-indigo-50/50 p-3 rounded-lg">
                    <span>Balanced Ledger Total Verification</span>
                    <div className="flex gap-4 font-mono text-slate-950">
                      <span className="w-24 text-right">PKR {totalDebitsSum.toLocaleString()}</span>
                      <span className="w-24 text-right text-indigo-600">PKR {totalCreditsSum.toLocaleString()}</span>
                    </div>
                  </div>
                  {Math.abs(totalDebitsSum - totalCreditsSum) < 0.05 ? (
                    <p className="mt-2 text-xs text-emerald-600 font-semibold flex items-center gap-1 justify-end">
                      <Check className="h-3.5 w-3.5" /> Ledger is perfectly in balance (Trial Balance verified).
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-rose-600 font-semibold flex items-center gap-1 justify-end">
                      <AlertCircle className="h-3.5 w-3.5" /> Out of balance! Diff: PKR {Math.abs(totalDebitsSum - totalCreditsSum).toFixed(2)}
                    </p>
                  )}
                </div>

                {/* 2. Profit & Loss Statement (Income Statement) */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-emerald-600" />
                        Profit & Loss Statement (P&L)
                      </h3>
                      <span className="text-xs text-slate-400">Interim Financial Period</span>
                    </div>

                    <div className="space-y-4">
                      {/* Revenue section */}
                      <div>
                        <div className="flex justify-between text-sm font-bold text-slate-800 border-b border-slate-100 pb-1">
                          <span>1. Operating Revenue</span>
                          <span>PKR {totalRev.toLocaleString()}</span>
                        </div>
                        <div className="pl-4 mt-1 space-y-1">
                          {revenues.map(a => (
                            <div key={a.id} className="flex justify-between text-xs text-slate-500 font-mono">
                              <span>{a.name} ({a.code})</span>
                              <span>PKR {a.balance.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Direct costs */}
                      <div>
                        <div className="flex justify-between text-sm font-bold text-slate-800 border-b border-slate-100 pb-1">
                          <span>2. Direct Costs (COGS)</span>
                          <span className="text-rose-600">(PKR {totalDirectCost.toLocaleString()})</span>
                        </div>
                        <div className="pl-4 mt-1 space-y-1">
                          {directExpenses.map(a => (
                            <div key={a.id} className="flex justify-between text-xs text-slate-500 font-mono">
                              <span>{a.name}</span>
                              <span>PKR {a.balance.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Gross Margin */}
                      <div className="flex justify-between text-sm font-extrabold text-slate-900 bg-slate-50 p-2 rounded">
                        <span>Gross Profit Margin</span>
                        <span>PKR {grossProfit.toLocaleString()}</span>
                      </div>

                      {/* Indirect Operating Costs */}
                      <div>
                        <div className="flex justify-between text-sm font-bold text-slate-800 border-b border-slate-100 pb-1">
                          <span>3. Operating & Administrative Expenses</span>
                          <span className="text-rose-600">(PKR {totalIndirectCost.toLocaleString()})</span>
                        </div>
                        <div className="pl-4 mt-1 space-y-1">
                          {indirectExpenses.map(a => (
                            <div key={a.id} className="flex justify-between text-xs text-slate-500 font-mono">
                              <span>{a.name}</span>
                              <span>PKR {a.balance.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Net Profit row */}
                  <div className="border-t-2 border-dashed border-slate-200 pt-4 mt-6">
                    <div className="flex justify-between text-base font-extrabold p-3 rounded-lg bg-emerald-50 text-emerald-900">
                      <span>Operating Net Earnings (Net Income)</span>
                      <span>PKR {netOperatingProfit.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Detailed General Ledger Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-indigo-600" />
                      Detailed Ledger Audit Card
                    </h3>
                    <p className="text-xs text-slate-500">Track all journal entries affecting a specific ledger account chronologically.</p>
                  </div>

                  <div className="min-w-xs">
                    <select
                      value={selectedLedgerAccount}
                      onChange={(e) => setSelectedLedgerAccount(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>
                          {acc.code} - {acc.name} ({acc.type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Ledger posting rows */}
                <div className="overflow-hidden rounded-lg border border-slate-100">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Voucher No</th>
                        <th className="py-2.5 px-4">Description</th>
                        <th className="py-2.5 px-4 text-right">Debit Posting</th>
                        <th className="py-2.5 px-4 text-right">Credit Posting</th>
                        <th className="py-2.5 px-4 text-right">Rolling Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {/* Starting balance row */}
                      <tr className="bg-slate-50/50 font-semibold text-xs text-slate-500">
                        <td className="py-2 px-4" colSpan={3}>Account Starting Balance (Inferenced from current state)</td>
                        <td className="py-2 px-4 text-right">-</td>
                        <td className="py-2 px-4 text-right">-</td>
                        <td className="py-2 px-4 text-right font-mono">PKR {ledgerStartBal.toLocaleString()}</td>
                      </tr>

                      {ledgerPostings.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No posted transaction lines logged against this account.
                          </td>
                        </tr>
                      ) : (
                        ledgerPostings.map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono text-xs">{p.date}</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{p.entryNo}</td>
                            <td className="py-2.5 px-4">{p.description}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-900">
                              {p.type === "Debit" ? `PKR ${p.amount.toLocaleString()}` : "-"}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-indigo-600">
                              {p.type === "Credit" ? `PKR ${p.amount.toLocaleString()}` : "-"}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-950">
                              PKR {p.balanceAfter.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Accounts Receivable & Accounts Payable Overdue Aging Report */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="border-b border-slate-100 pb-4 mb-6">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-rose-500" />
                    AR & AP Overdue Aging Analysis Report
                  </h3>
                  <p className="text-xs text-slate-500">Categorizes outstanding invoices (Receivables) and supplier bills (Payables) based on how long they have been unpaid.</p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  {/* Customer Receivables Aging */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Users className="h-4 w-4 text-indigo-600" />
                      Accounts Receivable (AR) Aging buckets
                    </h4>
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {(agingData?.customersAging || []).map((bucket: any, idx: number) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                          <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">{bucket.bucket}</span>
                          <span className="text-xs font-bold text-slate-800 block mt-1 font-mono text-indigo-600">PKR {bucket.amount.toLocaleString()}</span>
                          <span className="text-[9px] text-slate-400 mt-0.5 block font-semibold">{bucket.count} Accounts</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Vendor Payables Aging */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-emerald-600" />
                      Accounts Payable (AP) Aging buckets
                    </h4>
                    <div className="grid grid-cols-5 gap-2 text-center">
                      {(agingData?.vendorsAging || []).map((bucket: any, idx: number) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                          <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">{bucket.bucket}</span>
                          <span className="text-xs font-bold text-slate-800 block mt-1 font-mono text-emerald-600">PKR {bucket.amount.toLocaleString()}</span>
                          <span className="text-[9px] text-slate-400 mt-0.5 block font-semibold">{bucket.count} Suppliers</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Aging bar chart visualizer */}
                <div className="mt-8 border-t border-slate-100 pt-6">
                  <h4 className="text-sm font-bold text-slate-800 mb-4">Overdue Liability Breakdown comparison</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(agingData?.customersAging || []).map((b: any, idx: number) => ({
                          bucket: b.bucket,
                          "Accounts Receivable (AR)": b.amount,
                          "Accounts Payable (AP)": agingData?.vendorsAging?.[idx]?.amount || 0
                        }))}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <XAxis dataKey="bucket" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(value) => `PKR ${Number(value).toLocaleString()}`} />
                        <Legend />
                        <Bar dataKey="Accounts Receivable (AR)" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Accounts Payable (AP)" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* --- MODALS --- */}

      {/* 1. Account CRUD Modal */}
      {accountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {selectedAccount ? `Configure Account: ${selectedAccount.code}` : "Add General Ledger Account"}
              </h3>
              <button onClick={() => setAccountModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAccountSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Account Code *</label>
                  <input
                    type="text"
                    disabled={!!selectedAccount}
                    value={accountForm.code}
                    onChange={(e) => setAccountForm({ ...accountForm, code: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
                    placeholder="e.g. 1100, 5200"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Account Type *</label>
                  <select
                    disabled={!!selectedAccount}
                    value={accountForm.type}
                    onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value as Account["type"] })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Asset">Asset (Cash, Receivables, Stock)</option>
                    <option value="Liability">Liability (Payables, Tax)</option>
                    <option value="Equity">Equity (Capital, Earnings)</option>
                    <option value="Revenue">Revenue (Income, Solar Sales)</option>
                    <option value="Expense">Expense (COGS, Rent, Utilities)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Account Name *</label>
                <input
                  type="text"
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="e.g. Meezan Operating Bank Account"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Group Category *</label>
                  <input
                    type="text"
                    value={accountForm.group}
                    onChange={(e) => setAccountForm({ ...accountForm, group: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. Cash & Bank, Operating Costs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Initial Balance (PKR)</label>
                  <input
                    type="number"
                    disabled={!!selectedAccount}
                    value={accountForm.balance || ""}
                    onChange={(e) => setAccountForm({ ...accountForm, balance: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Parent Group Account (Optional)</label>
                <select
                  disabled={!!selectedAccount}
                  value={accountForm.parentId}
                  onChange={(e) => setAccountForm({ ...accountForm, parentId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">No Parent (Root Account)</option>
                  {accounts.filter(a => !a.parentId).map(a => (
                    <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Description</label>
                <textarea
                  value={accountForm.description}
                  onChange={(e) => setAccountForm({ ...accountForm, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  rows={2}
                  placeholder="Add details regarding this general ledger node."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAccountModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-indigo-400"
                >
                  {actionLoading ? "Processing..." : selectedAccount ? "Save Changes" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Journal Entry CRUD Modal */}
      {journalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-indigo-600" />
                Post General Ledger Double-Entry Journal Entry
              </h3>
              <button onClick={() => setJournalModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJournalSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Posting Date *</label>
                  <input
                    type="date"
                    value={journalForm.date}
                    onChange={(e) => setJournalForm({ ...journalForm, date: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Reference #</label>
                  <input
                    type="text"
                    value={journalForm.reference}
                    onChange={(e) => setJournalForm({ ...journalForm, reference: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. INV-1001"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Voucher Status</label>
                  <select
                    value={journalForm.status}
                    onChange={(e) => setJournalForm({ ...journalForm, status: e.target.value as any })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Posted">Posted (Adjusts Balances immediately)</option>
                    <option value="Draft">Draft (Voucher worksheet only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Description / Memo *</label>
                <input
                  type="text"
                  value={journalForm.description}
                  onChange={(e) => setJournalForm({ ...journalForm, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Enter high-level voucher memo details"
                  required
                />
              </div>

              {/* Journal lines section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold uppercase text-slate-500">Voucher Ledger Lines</span>
                  <button
                    type="button"
                    onClick={addJournalLine}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Line
                  </button>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {journalForm.lines.map((line, idx) => (
                    <div key={idx} className="flex gap-2 items-center border border-slate-100 p-2 rounded-lg bg-slate-50/50">
                      <div className="flex-1 min-w-xs">
                        <select
                          value={line.accountId}
                          onChange={(e) => updateJournalLine(idx, "accountId", e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          required
                        >
                          <option value="">Select Account...</option>
                          {accounts.map(acc => (
                            <option key={acc.id} value={acc.id}>{acc.code} - {acc.name} ({acc.type})</option>
                          ))}
                        </select>
                      </div>

                      <div className="w-24">
                        <select
                          value={line.type}
                          onChange={(e) => updateJournalLine(idx, "type", e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="Debit">Debit</option>
                          <option value="Credit">Credit</option>
                        </select>
                      </div>

                      <div className="w-32">
                        <input
                          type="number"
                          value={line.amount || ""}
                          onChange={(e) => updateJournalLine(idx, "amount", Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-mono font-bold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Amount"
                          required
                        />
                      </div>

                      <div className="flex-1">
                        <input
                          type="text"
                          value={line.description}
                          onChange={(e) => updateJournalLine(idx, "description", e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                          placeholder="Line Memo (optional)"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={journalForm.lines.length <= 2}
                        onClick={() => removeJournalLine(idx)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live double entry verification footer */}
              {(() => {
                let dSum = 0;
                let cSum = 0;
                journalForm.lines.forEach(l => {
                  if (l.type === "Debit") dSum += l.amount;
                  else cSum += l.amount;
                });
                const diff = Math.abs(dSum - cSum);
                const isBalanced = diff < 0.05;

                return (
                  <div className="bg-slate-50 rounded-xl p-4 flex justify-between items-center text-xs">
                    <div className="flex gap-4">
                      <div>
                        <span className="text-slate-400 font-semibold block uppercase">Total Debits</span>
                        <span className="font-mono text-sm font-extrabold text-slate-900">PKR {dSum.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-semibold block uppercase">Total Credits</span>
                        <span className="font-mono text-sm font-extrabold text-slate-900">PKR {cSum.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      {isBalanced ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 text-emerald-800 px-3 py-1 font-semibold border border-emerald-200">
                          <Check className="h-4 w-4 text-emerald-600" /> Voucher Balanced
                        </span>
                      ) : (
                        <div>
                          <span className="text-rose-600 font-bold block">Imbalance: PKR {diff.toLocaleString()}</span>
                          <span className="text-[10px] text-slate-400">Total Debits must exactly equal Total Credits.</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setJournalModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-indigo-400"
                >
                  {actionLoading ? "Processing..." : "Save Voucher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Expense Recording Modal */}
      {expenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="h-5 w-5 text-emerald-600" />
                Record Corporate Expenditure
              </h3>
              <button onClick={() => setExpenseModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Expense Date *</label>
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Category Category *</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Utilities">Utilities (Electricity, Internet)</option>
                    <option value="Rent">Rent (Offices, Workshop)</option>
                    <option value="Salaries">Staff Salaries</option>
                    <option value="Supplies">Office Supplies</option>
                    <option value="Misc">Miscellaneous Operatives</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Debit Expense Ledger Account *</label>
                <select
                  value={expenseForm.accountId}
                  onChange={(e) => setExpenseForm({ ...expenseForm, accountId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                  required
                >
                  <option value="">Select Expense account...</option>
                  {accounts.filter(a => a.type === "Expense").map(a => (
                    <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Credit payment account (Cash/Bank) *</label>
                <select
                  value={expenseForm.paymentAccountId}
                  onChange={(e) => setExpenseForm({ ...expenseForm, paymentAccountId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                  required
                >
                  <option value="">Select Liquid account...</option>
                  {accounts.filter(a => ["Asset"].includes(a.type) && a.group.includes("Cash")).map(a => (
                    <option key={a.id} value={a.id}>{a.code} - {a.name} (PKR {a.balance.toLocaleString()})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Base Amount (PKR) *</label>
                  <input
                    type="number"
                    value={expenseForm.amount || ""}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono font-bold"
                    placeholder="Base billing amount"
                    required
                  />
                </div>

                <div className="flex items-center pt-5 pl-2">
                  <input
                    id="includeTax"
                    type="checkbox"
                    checked={expenseForm.includeTax}
                    onChange={(e) => setExpenseForm({ ...expenseForm, includeTax: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="includeTax" className="ml-2 text-xs font-bold text-slate-600">
                    Apply Input GST (18%)
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Payment Method</label>
                  <select
                    value={expenseForm.paymentMethod}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="Bank Transfer">Bank Transfer (HBL)</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Corporate Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Reference #</label>
                  <input
                    type="text"
                    value={expenseForm.referenceNo}
                    onChange={(e) => setExpenseForm({ ...expenseForm, referenceNo: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Bill id, cheque reference"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase">Expense Notes</label>
                <textarea
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  rows={2}
                  placeholder="Record additional bill details..."
                />
              </div>

              {/* Total display summary */}
              <div className="bg-slate-50 rounded-xl p-3 text-xs font-semibold flex justify-between items-center text-slate-600 border border-slate-100">
                <span>Calculated Net Payable:</span>
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  PKR {(expenseForm.amount + (expenseForm.includeTax ? Math.round(expenseForm.amount * 0.18) : 0)).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setExpenseModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-emerald-400"
                >
                  {actionLoading ? "Saving..." : "Record Expense Bill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Journal Entry Detail Modal */}
      {selectedJournal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Journal Voucher Detail</h3>
                <span className="text-xs font-mono font-bold text-indigo-600">{selectedJournal.entryNo}</span>
              </div>
              <button onClick={() => setSelectedJournal(null)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Voucher Date</span>
                  <span className="font-semibold text-slate-800 text-sm">{selectedJournal.date}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Reference</span>
                  <span className="font-mono text-slate-800 text-sm">{selectedJournal.reference || "N/A"}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 text-xs font-semibold block uppercase">Memo</span>
                <p className="text-sm text-slate-700 mt-1">{selectedJournal.description}</p>
              </div>

              {/* Lines detail Table */}
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-3">Account Code</th>
                      <th className="py-2 px-3">Account Name</th>
                      <th className="py-2 px-3 text-right">Debit</th>
                      <th className="py-2 px-3 text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {selectedJournal.lines.map((l, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-slate-500">{l.accountCode}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{l.accountName}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {l.type === "Debit" ? `PKR ${l.amount.toLocaleString()}` : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-600">
                          {l.type === "Credit" ? `PKR ${l.amount.toLocaleString()}` : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-400 font-semibold bg-slate-50 p-3 rounded-lg">
                <span>Created By: {selectedJournal.created_by}</span>
                <span className="text-emerald-600 flex items-center gap-1">
                  <Check className="h-4 w-4" /> Posted GL Record
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-5">
              <button
                onClick={() => setSelectedJournal(null)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Customer Payment Modal */}
      {customerPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-600" />
                Receive Customer Cash Payment
              </h3>
              <button onClick={() => setCustomerPaymentModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCustomerPaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Select Customer</label>
                <select
                  value={customerPaymentForm.customerId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    const defaultInvoice = receivables.find(r => r.customerId === cid && r.balanceDue > 0);
                    setCustomerPaymentForm(prev => ({
                      ...prev,
                      customerId: cid,
                      invoiceId: defaultInvoice ? defaultInvoice.id : "",
                      amount: defaultInvoice ? defaultInvoice.balanceDue : 0
                    }));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Customer --</option>
                  {customerProfiles.map(p => (
                    <option key={p.customerId} value={p.customerId}>
                      {p.customerName} (Bal: PKR {p.outstandingBalance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {customerPaymentForm.customerId && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Outstanding Invoice Link (Optional)</label>
                  <select
                    value={customerPaymentForm.invoiceId}
                    onChange={(e) => {
                      const invId = e.target.value;
                      const inv = receivables.find(r => r.id === invId);
                      setCustomerPaymentForm(prev => ({
                        ...prev,
                        invoiceId: invId,
                        amount: inv ? inv.balanceDue : prev.amount
                      }));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">-- General Payment (No invoice link) --</option>
                    {receivables
                      .filter(r => r.customerId === customerPaymentForm.customerId && r.balanceDue > 0)
                      .map(r => (
                        <option key={r.id} value={r.id}>
                          {r.invoiceNo} (Due: PKR {r.balanceDue.toLocaleString()})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Amount Received (PKR)</label>
                  <input
                    type="number"
                    value={customerPaymentForm.amount || ""}
                    onChange={(e) => setCustomerPaymentForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none font-mono"
                    required
                    min={1}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Payment Date</label>
                  <input
                    type="date"
                    value={customerPaymentForm.paymentDate}
                    onChange={(e) => setCustomerPaymentForm(prev => ({ ...prev, paymentDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Receipt Instrument</label>
                  <select
                    value={customerPaymentForm.paymentMethod}
                    onChange={(e) => setCustomerPaymentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    required
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online Portal">Online Portal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Ref / Cheque Number</label>
                  <input
                    type="text"
                    value={customerPaymentForm.referenceNo}
                    onChange={(e) => setCustomerPaymentForm(prev => ({ ...prev, referenceNo: e.target.value }))}
                    placeholder="e.g. TXN-10023, CHQ-591"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Memo Remarks</label>
                <textarea
                  value={customerPaymentForm.notes}
                  onChange={(e) => setCustomerPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Memo description of funds received..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCustomerPaymentModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:bg-indigo-400"
                >
                  {actionLoading ? "Processing..." : "Receive Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Vendor Payment Modal */}
      {vendorPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-5 w-5 text-emerald-600" />
                Disburse Supplier Payment
              </h3>
              <button onClick={() => setVendorPaymentModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVendorPaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Select Vendor</label>
                <select
                  value={vendorPaymentForm.vendorId}
                  onChange={(e) => {
                    const vid = e.target.value;
                    const defaultPayable = payables.find(p => p.vendorId === vid && p.balanceDue > 0);
                    setVendorPaymentForm(prev => ({
                      ...prev,
                      vendorId: vid,
                      payableId: defaultPayable ? defaultPayable.id : "",
                      amount: defaultPayable ? defaultPayable.balanceDue : 0
                    }));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Vendor / Supplier --</option>
                  {vendorProfiles.map(p => (
                    <option key={p.vendorId} value={p.vendorId}>
                      {p.vendorName} (Due: PKR {p.outstandingBalance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {vendorPaymentForm.vendorId && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Outstanding Bill Link (Optional)</label>
                  <select
                    value={vendorPaymentForm.payableId}
                    onChange={(e) => {
                      const payId = e.target.value;
                      const pay = payables.find(p => p.id === payId);
                      setVendorPaymentForm(prev => ({
                        ...prev,
                        payableId: payId,
                        amount: pay ? pay.balanceDue : prev.amount
                      }));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- General Disbursement (No bill link) --</option>
                    {payables
                      .filter(p => p.vendorId === vendorPaymentForm.vendorId && p.balanceDue > 0)
                      .map(p => (
                        <option key={p.id} value={p.id}>
                          {p.payableNo} (Due: PKR {p.balanceDue.toLocaleString()})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Amount Paid (PKR)</label>
                  <input
                    type="number"
                    value={vendorPaymentForm.amount || ""}
                    onChange={(e) => setVendorPaymentForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none font-mono"
                    required
                    min={1}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Disbursal Date</label>
                  <input
                    type="date"
                    value={vendorPaymentForm.paymentDate}
                    onChange={(e) => setVendorPaymentForm(prev => ({ ...prev, paymentDate: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Disbursal Instrument</label>
                  <select
                    value={vendorPaymentForm.paymentMethod}
                    onChange={(e) => setVendorPaymentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    required
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Transaction Reference No</label>
                  <input
                    type="text"
                    value={vendorPaymentForm.referenceNo}
                    onChange={(e) => setVendorPaymentForm(prev => ({ ...prev, referenceNo: e.target.value }))}
                    placeholder="e.g. TRF-9092, CHQ-203"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Disbursal Remarks</label>
                <textarea
                  value={vendorPaymentForm.notes}
                  onChange={(e) => setVendorPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Memo notes on supplier payout..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setVendorPaymentModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:bg-emerald-400"
                >
                  {actionLoading ? "Disbursing..." : "Confirm Pay supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Credit Request Modal */}
      {creditRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Settings className="h-5 w-5 text-indigo-600" />
                Request Credit Limit Change
              </h3>
              <button onClick={() => setCreditRequestModal(false)} className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreditRequestSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Select Customer</label>
                <select
                  value={creditRequestForm.customerId}
                  onChange={(e) => setCreditRequestForm(prev => ({ ...prev, customerId: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Customer --</option>
                  {customerProfiles.map(p => (
                    <option key={p.customerId} value={p.customerId}>
                      {p.customerName} (Current Credit: PKR {p.creditLimit.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Requested Limit (PKR)</label>
                <input
                  type="number"
                  value={creditRequestForm.requestedLimit || ""}
                  onChange={(e) => setCreditRequestForm(prev => ({ ...prev, requestedLimit: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none font-mono font-bold"
                  required
                  min={0}
                  placeholder="e.g. 5000000"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Justification Remarks</label>
                <textarea
                  value={creditRequestForm.notes}
                  onChange={(e) => setCreditRequestForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="State the justification, commercial risk analysis, and customer rating context..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  rows={3}
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreditRequestModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:bg-indigo-400"
                >
                  {actionLoading ? "Submitting..." : "Submit Credit Change Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
