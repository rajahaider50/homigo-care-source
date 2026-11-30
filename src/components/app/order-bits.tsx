import { Check } from "lucide-react";
import { ORDER_FLOW, ORDER_LABEL, type Order } from "@/lib/pro/platform";

export const fmtRs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

/** Status steps: placed, confirmed, on the way / collected, delivered / done. */
export function OrderSteps({ o }: { o: Order }) {
  if (o.status === "cancelled")
    return <p className="text-[13px] font-semibold text-muted-foreground">Cancelled</p>;
  const at = ORDER_FLOW.indexOf(o.status);
  return (
    <ol className="grid grid-cols-4 gap-1">
      {ORDER_FLOW.map((s, i) => (
        <li key={s} className="text-center">
          <span
            className={`mx-auto grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold ${i <= at ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
          >
            {i <= at ? <Check className="h-4 w-4" /> : i + 1}
          </span>
          <span
            className={`mt-1 block text-[11px] leading-tight ${i <= at ? "text-primary-deep" : "text-muted-foreground"}`}
          >
            {ORDER_LABEL[o.kind][s]}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function MemberPicker({
  members,
  value,
  onChange,
}: {
  members: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {members.map((m) => (
        <button
          key={m}
          onClick={() => onChange(m)}
          className={`press shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${value === m ? "bg-primary text-primary-foreground" : "bg-card text-primary-deep shadow-card"}`}
        >
          {m.split(" ")[0]}
        </button>
      ))}
    </div>
  );
}
