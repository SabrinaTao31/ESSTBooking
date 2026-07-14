import { useEffect, useState } from "react";
import {
  Minus,
  Package,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

const emptyForm = {
  name: "",
  description: "",
  total_quantity: "",
};

function AdminAnnexes() {
  const [annexes, setAnnexes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAnnexes() {
    setLoading(true);

    const { data, error: loadError } = await supabase
      .from("annexes")
      .select("*")
      .order("name");

    if (loadError) {
      console.error(loadError);
      setError("Impossible de charger les annexes.");
      setLoading(false);
      return;
    }

    setAnnexes(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadAnnexes();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function openEdit(annex) {
    setEditing(annex);
    setForm({
      name: annex.name,
      description: annex.description ?? "",
      total_quantity: String(annex.total_quantity),
    });
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const quantity = Number(form.total_quantity);

    if (!form.name.trim()) {
      setError("Le nom est obligatoire.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      setError("Le stock doit être un nombre entier positif.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      total_quantity: quantity,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from("annexes").update(payload).eq("id", editing.id)
      : await supabase.from("annexes").insert({
          ...payload,
          status: "active",
        });

    setSaving(false);

    if (result.error) {
      console.error(result.error);
      setError("Impossible d’enregistrer l’annexe.");
      return;
    }

    setModalOpen(false);
    setMessage(editing ? "Annexe modifiée." : "Annexe créée.");
    await loadAnnexes();
  }

  async function changeStock(annex, difference) {
    const nextQuantity = Math.max(0, annex.total_quantity + difference);

    const { error: updateError } = await supabase
      .from("annexes")
      .update({
        total_quantity: nextQuantity,
        updated_at: new Date().toISOString(),
      })
      .eq("id", annex.id);

    if (updateError) {
      console.error(updateError);
      setError("Impossible de modifier le stock.");
      return;
    }

    await loadAnnexes();
  }

  async function toggleStatus(annex) {
    const nextStatus = annex.status === "active" ? "disabled" : "active";

    const { error: updateError } = await supabase
      .from("annexes")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", annex.id);

    if (updateError) {
      console.error(updateError);
      setError("Impossible de modifier le statut.");
      return;
    }

    await loadAnnexes();
  }

  async function deleteAnnex(annex) {
    if (!window.confirm(`Supprimer « ${annex.name} » ?`)) return;

    const { error: deleteError } = await supabase
      .from("annexes")
      .delete()
      .eq("id", annex.id);

    if (deleteError) {
      console.error(deleteError);
      setError("Impossible de supprimer cette annexe.");
      return;
    }

    await loadAnnexes();
  }

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0057B8]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
            Annexes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gérez les équipements mobiles et leur stock.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#0057B8] px-4 py-3 text-sm font-semibold text-white"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Nouvelle annexe</span>
        </button>
      </header>

      {error && (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </p>
      )}

      <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : annexes.length === 0 ? (
          <p className="rounded-2xl bg-white/70 p-5 text-sm text-slate-500">
            Aucune annexe enregistrée.
          </p>
        ) : (
          annexes.map((annex) => {
            const active = annex.status === "active";

            return (
              <article
                key={annex.id}
                className="rounded-[22px] border border-white/80 bg-white/80 p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                      <Package size={19} />
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-slate-950">
                        {annex.name}
                      </h2>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {active ? "Active" : "Désactivée"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEdit(annex)}
                    className="rounded-xl bg-[#EAF3FF] p-2 text-[#0057B8]"
                  >
                    <Pencil size={16} />
                  </button>
                </div>

                {annex.description && (
                  <p className="mt-3 line-clamp-2 text-sm text-slate-500">
                    {annex.description}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 p-3">
                  <span className="text-sm font-semibold text-slate-600">Stock</span>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => changeStock(annex, -1)}
                      className="rounded-xl bg-white p-2 text-slate-600 shadow-sm"
                    >
                      <Minus size={16} />
                    </button>

                    <span className="min-w-8 text-center text-lg font-bold text-slate-950">
                      {annex.total_quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => changeStock(annex, 1)}
                      className="rounded-xl bg-[#0057B8] p-2 text-white"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(annex)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    <Power size={16} />
                    {active ? "Désactiver" : "Réactiver"}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteAnnex(annex)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700"
                  >
                    <Trash2 size={16} />
                    Supprimer
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/40 backdrop-blur-sm sm:items-center sm:p-5">
          <section className="w-full rounded-t-[30px] bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-[30px]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0057B8]">
                  Administration
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {editing ? "Modifier l’annexe" : "Nouvelle annexe"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full bg-slate-100 p-2 text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Nom de l’annexe"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
              />

              <input
                type="number"
                min="0"
                value={form.total_quantity}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    total_quantity: event.target.value,
                  }))
                }
                placeholder="Stock total"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
              />

              <textarea
                rows="3"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Description facultative"
                className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-[#0057B8] px-5 py-3.5 font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default AdminAnnexes;