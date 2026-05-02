export function formatINR(amount: number): string {
  if (isNaN(amount)) return "₹0";
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Math.abs(amount));
  return formatted;
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 10000000) return `₹${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(abs / 1000).toFixed(1)}K`;
  return formatINR(amount);
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function generateUPILink(upiId: string, name: string, amount: number, note: string): string {
  const encoded = encodeURIComponent(note);
  return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR&tn=${encoded}`;
}

export function getUPIAppLink(app: string, upiId: string, name: string, amount: number, note: string): string {
  const base = generateUPILink(upiId, name, amount, note);
  switch (app) {
    case "gpay": return `gpay://upi/pay?${base.split("?")[1]}`;
    case "phonepe": return `phonepe://pay?${base.split("?")[1]}`;
    case "paytm": return `paytmmp://pay?${base.split("?")[1]}`;
    default: return base;
  }
}

export function simplifyDebts(balances: Record<string, number>): Array<{ from: string; to: string; amount: number }> {
  const result: Array<{ from: string; to: string; amount: number }> = [];
  const creditors = Object.entries(balances).filter(([, b]) => b > 0).sort((a, b) => b[1] - a[1]);
  const debtors = Object.entries(balances).filter(([, b]) => b < 0).sort((a, b) => a[1] - b[1]);

  let ci = 0, di = 0;
  const cred = creditors.map(([id, amt]) => ({ id, amt }));
  const debt = debtors.map(([id, amt]) => ({ id, amt: -amt }));

  while (ci < cred.length && di < debt.length) {
    const settle = Math.min(cred[ci].amt, debt[di].amt);
    if (settle > 0.5) {
      result.push({ from: debt[di].id, to: cred[ci].id, amount: Math.round(settle * 100) / 100 });
    }
    cred[ci].amt -= settle;
    debt[di].amt -= settle;
    if (cred[ci].amt < 0.5) ci++;
    if (debt[di].amt < 0.5) di++;
  }
  return result;
}
