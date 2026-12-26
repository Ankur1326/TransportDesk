"use client";

import { Button } from "@/components/Button";
import { Input } from "@/components/ui/Input";
import { Trash2 } from "@/components/icons";
import type { ChargeDefinition } from "@/lib/charges";

interface ChargeSettingsSectionProps {
  target: "bilty" | "bill";
  charges: ChargeDefinition[];
  onAdd: () => void;
  onUpdate: (
    id: string,
    update: Partial<Pick<ChargeDefinition, "name" | "defaultAmount">>
  ) => void;
  onToggle: (id: string, included: boolean) => void;
  onRemove: (id: string) => void;
}

export function ChargeSettingsSection({
  target,
  charges,
  onAdd,
  onUpdate,
  onToggle,
  onRemove,
}: ChargeSettingsSectionProps) {
  const label = target === "bilty" ? "Bilty" : "Invoice / Bill";

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">Charges on {label}</h3>
          <p className="mt-1 text-xs text-slate-500">
            Choose which charges are available on this document. Names and default amounts are shared across documents.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={charges.length >= 40}
          onClick={onAdd}
        >
          Add charge
        </Button>
      </header>

      <div className="space-y-2">
        {charges.map((charge) => {
          const included = target === "bilty" ? charge.includeOnBilty : charge.includeOnBill;

          return (
            <div
              key={charge.id}
              className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(8rem,0.7fr)_auto_auto]"
            >
              <Input
                size="compact"
                label="Charge name"
                maxLength={60}
                value={charge.name}
                onChange={(event) => onUpdate(charge.id, { name: event.target.value })}
              />
              <Input
                size="compact"
                label="Default amount (₹)"
                type="number"
                min={0}
                max={1000000000}
                step="0.01"
                placeholder="Not set"
                value={charge.defaultAmount ?? ""}
                onChange={(event) => {
                  const rawAmount = event.target.value;
                  onUpdate(charge.id, {
                    defaultAmount: rawAmount === "" ? null : Number(rawAmount),
                  });
                }}
              />
              <label className="flex min-h-9 items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={included}
                  onChange={(event) => onToggle(charge.id, event.target.checked)}
                />
                Use on {label}
              </label>
              <button
                type="button"
                aria-label={`Remove ${charge.name || "charge"} from all documents`}
                title="Remove charge from all documents"
                className="flex h-8 items-center gap-1 justify-self-end rounded-md px-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700"
                onClick={() => onRemove(charge.id)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
