import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Package, RefreshCw, X } from "lucide-react";
import { supabase } from "../../lib/supabase";

function UserBookings() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadBookings() {
    setLoading(true);
    setError("");

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      setError("Votre session a expiré.");
      setLoading(false);
      return;
    }

    const { data, error: loadError } = await supabase
      .from("bookings")
      .select(`
        id,
        starts_at,
        ends_at,
        reason,
        status,
        admin_comment,
        created_at,
        rooms ( id, name, capacity ),
        booking_annexes (
          quantity,
          annexes ( id, name )
        )
      `)
      .eq("user_id", user.id)
      .order("starts_at", { ascending: false });

    if (loadError) {
      console.error(loadError);
      setError("Impossible de charger vos réservations.");
      setLoading(false);
      return;
    }

    setBookings(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadBookings();
  }, []);

  const filteredBookings = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter((booking) => booking.status === filter);
  }, [bookings, filter]);

  async function cancelBooking(booking) {
    if (!window.confirm(`Annuler votre demande pour « ${booking.rooms?.name ?? "cette salle"} » ?`)) return;

    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("bookings")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", booking.id)
      .eq("status", "pending");

    if (updateError) {
      console.error(updateError);
      setError("La réservation n’a pas pu être annulée.");
      return;
    }

    setMessage("Votre demande a été annulée.");
    await loadBookings();
  }

  const formatDate = (value) => new Intl.DateTimeFormat("fr-FR", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
  }).format(new Date(value));

  const formatTime = (value) => new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(value));

  const statusData = {
    pending: { label: "En attente", style: "bg-amber-50 text-amber-700" },
    confirmed: { label: "Confirmée", style: "bg-emerald-50 text-emerald-700" },
    rejected: { label: "Refusée", style: "bg-rose-50 text-rose-700" },
    cancelled: { label: "Annulée", style: "bg-slate-100 text-slate-600" },
  };

  const filters = [
    ["all", "Toutes"], ["pending", "En attente"], ["confirmed", "Confirmées"],
    ["rejected", "Refusées"], ["cancelled", "Annulées"],
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0057B8]">Espace utilisateur</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">Mes réservations</h1>
          <p className="mt-1 text-sm text-slate-500">Suivez le statut de toutes vos demandes.</p>
        </div>
        <button type="button" onClick={loadBookings} className="rounded-2xl bg-white p-3 text-slate-600 shadow-sm ring-1 ring-slate-200" aria-label="Actualiser">
          <RefreshCw size={18} />
        </button>
      </header>

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {filters.map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${filter === value ? "bg-[#0057B8] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label}
          </button>
        ))}
      </div>

      <section className="mt-5 space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : filteredBookings.length === 0 ? (
          <div className="rounded-[22px] bg-white/75 p-6 text-center shadow-sm">
            <CalendarDays className="mx-auto text-slate-400" />
            <p className="mt-3 font-semibold text-slate-700">Aucune réservation</p>
            <p className="mt-1 text-sm text-slate-500">Vos futures demandes apparaîtront ici.</p>
          </div>
        ) : (
          filteredBookings.map((booking) => {
            const status = statusData[booking.status] ?? statusData.pending;
            const annexes = booking.booking_annexes ?? [];

            return (
              <article key={booking.id} className="rounded-[22px] border border-white/80 bg-white/80 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-slate-950">{booking.rooms?.name ?? "Salle inconnue"}</h2>
                    <p className="mt-1 text-sm font-medium text-slate-600">{formatDate(booking.starts_at)}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-500"><Clock3 size={15} />{formatTime(booking.starts_at)} → {formatTime(booking.ends_at)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Motif</p>
                  <p className="mt-1 text-sm text-slate-600">{booking.reason}</p>
                </div>

                {annexes.length > 0 && (
                  <div className="mt-3">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><Package size={14} />Annexes</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {annexes.map((item) => (
                        <span key={item.annexes?.id} className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700">
                          {item.annexes?.name} × {item.quantity}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {booking.status === "rejected" && booking.admin_comment && (
                  <p className="mt-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">{booking.admin_comment}</p>
                )}

                {booking.status === "pending" && (
                  <button type="button" onClick={() => cancelBooking(booking)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    <X size={17} />Annuler la demande
                  </button>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}

export default UserBookings;