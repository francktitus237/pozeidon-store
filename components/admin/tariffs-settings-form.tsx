"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { updateTariffs } from "@/features/admin/settings-actions";
import type { TariffsConfig } from "@/lib/settings";

const inputCls =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-sky-500";

export function TariffsSettingsForm({ config }: { config: TariffsConfig }) {
  const [cities, setCities] = useState<{ name: string; fee: number; cod: boolean }[]>(
    Object.entries(config.deliveryCities).map(([name, fee]) => ({
      name,
      fee,
      cod: config.codCities.includes(name),
    }))
  );
  const [installation, setInstallation] = useState(config.installation);
  const [otherCityEnabled, setOtherCityEnabled] = useState(config.otherCityEnabled);
  const [localDelay, setLocalDelay] = useState(config.localDelay);
  const [otherDelay, setOtherDelay] = useState(config.otherDelay);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateTariffs({
        deliveryCities: Object.fromEntries(
          cities
            .filter((c) => c.name.trim())
            .map((c) => [c.name.trim(), Math.max(0, Math.round(c.fee || 0))])
        ),
        codCities: cities.filter((c) => c.cod && c.name.trim()).map((c) => c.name.trim()),
        otherCityEnabled,
        localDelay: localDelay.trim(),
        otherDelay: otherDelay.trim(),
        installation: installation
          .filter((o) => o.label.trim())
          .map((o) => ({
            key: o.key,
            label: o.label.trim(),
            price: o.price == null ? null : Math.max(0, Math.round(o.price)),
          })),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Frais de livraison */}
      <div>
        <p className="mb-2 text-sm font-semibold text-navy-900">
          Frais de livraison par ville
        </p>
        <div className="space-y-2">
          {cities.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className={`${inputCls} flex-1`}
                placeholder="Ville (ex : Douala)"
                value={c.name}
                title="Ville"
                onChange={(e) =>
                  setCities((l) =>
                    l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x))
                  )
                }
              />
              <input
                type="number"
                min={0}
                className={`${inputCls} w-32`}
                placeholder="0"
                value={c.fee}
                onChange={(e) =>
                  setCities((l) =>
                    l.map((x, j) =>
                      j === i ? { ...x, fee: Number(e.target.value) } : x
                    )
                  )
                }
              />
              <label
                className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"
                title="Paiement à la livraison possible dans cette ville"
              >
                <input
                  type="checkbox"
                  checked={c.cod}
                  onChange={(e) =>
                    setCities((l) =>
                      l.map((x, j) =>
                        j === i ? { ...x, cod: e.target.checked } : x
                      )
                    )
                  }
                  className="h-4 w-4 accent-navy-900"
                />
                COD
              </label>
              <button
                type="button"
                aria-label="Supprimer"
                className="rounded-md p-2 text-red-500 hover:bg-red-50"
                onClick={() => setCities((l) => l.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-2 flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm text-sky-700 hover:bg-sky-50"
          onClick={() =>
            setCities((l) => [...l, { name: "", fee: 0, cod: false }])
          }
        >
          <Plus className="h-4 w-4" /> Ajouter une ville
        </button>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Frais en FCFA — 0 = livraison gratuite. « COD » = paiement à la
          livraison possible (uniquement là où vous livrez vous-même ; les
          autres villes paient en ligne avant l&apos;expédition).
        </p>

        {/* Autre ville + délais */}
        <div className="mt-4 space-y-3 rounded-lg border bg-sky-50/50 p-4">
          <label className="flex items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={otherCityEnabled}
              onChange={(e) => setOtherCityEnabled(e.target.checked)}
              className="h-4 w-4 accent-navy-900"
            />
            Accepter les commandes d&apos;une autre ville (expédition — frais
            confirmés par WhatsApp)
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium">
                Délai affiché — villes locales
              </label>
              <input
                className={inputCls}
                value={localDelay}
                onChange={(e) => setLocalDelay(e.target.value)}
                placeholder="24 – 48 h"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium">
                Délai affiché — expédition hors ville
              </label>
              <input
                className={inputCls}
                value={otherDelay}
                onChange={(e) => setOtherDelay(e.target.value)}
                placeholder="3 – 5 jours ouvrables"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Forfaits d’installation */}
      <div className="border-t pt-5">
        <p className="mb-2 text-sm font-semibold text-navy-900">
          Forfaits d’installation
        </p>
        <div className="space-y-2">
          {installation.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className={`${inputCls} flex-1`}
                placeholder="Libellé (ex : Toiture simple)"
                value={o.label}
                onChange={(e) =>
                  setInstallation((l) =>
                    l.map((x, j) =>
                      j === i ? { ...x, label: e.target.value } : x
                    )
                  )
                }
              />
              <input
                type="number"
                min={0}
                className={`${inputCls} w-32`}
                placeholder="Sur devis"
                value={o.price ?? ""}
                onChange={(e) =>
                  setInstallation((l) =>
                    l.map((x, j) =>
                      j === i
                        ? {
                            ...x,
                            price:
                              e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          }
                        : x
                    )
                  )
                }
              />
              <button
                type="button"
                aria-label="Supprimer"
                className="rounded-md p-2 text-red-500 hover:bg-red-50"
                onClick={() =>
                  setInstallation((l) => l.filter((_, j) => j !== i))
                }
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-2 flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm text-sky-700 hover:bg-sky-50"
          onClick={() =>
            setInstallation((l) => [
              ...l,
              { key: `option_${l.length + 1}`, label: "", price: null },
            ])
          }
        >
          <Plus className="h-4 w-4" /> Ajouter un forfait
        </button>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Laissez le prix vide pour afficher « sur devis » au lieu d’un
          montant sur la fiche produit.
        </p>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
      >
        {saving ? "Enregistrement…" : saved ? "✓ Enregistré" : "Enregistrer"}
      </button>
    </form>
  );
}
