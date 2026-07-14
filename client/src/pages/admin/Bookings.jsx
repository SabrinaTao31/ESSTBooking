import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock3,
  Filter,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");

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
        rooms ( id, name ),
        profiles:user_id ( id, full_name, email )
      `)
      .order("created_at", { ascending: false });

    if (loadError) {
      console.error(loadError);
      setError("Impossible de charger les réservations.");
      setLoading(false);
      return;
    }

    setBookings(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    let result = bookings;

    if (filter !== "all") {
      result = result.filter((booking) => booking.status === filter);
    }

    if (search.trim()) {
      const value = search.toLowerCase();
      result = result.filter((booking) =>
        [
          booking.rooms?.name,
          booking.profiles?.full_name,
          booking.profiles?.email,
          booking.reason,
        ]
          .filter(Boolean)
          .some((item) => item.toLowerCase().includes(value))
      );
    }

    return result;
  }, [bookings, filter, search]);

  async function updateStatus(bookingId, status) {
    setError("");
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error: updateError } = await supabase
      .from("bookings")
      .update({
        status,
        reviewed_by: user?.id ?? null,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId);

    if (updateError) {
      console.error(updateError);
      setError("Impossible de mettre à jour la réservation.");
      return;
    }

    setMessage(
      status === "confirmed"
        ? "Réservation confirmée."
        : "Réservation refusée."
    );

    await loadBookings();
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(value));
  }

  const statusLabel = {
    pending: "En attente",
    confirmed: "Confirmée",
    rejected: "Refusée",
    cancelled: "Annulée",
  };

  const statusStyle = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-emerald-50 text-emerald-700",
    rejected: "bg-rose-50 text-rose-700",
    cancelled: "bg-slate-100 text-slate-600",
  };

  const filters = [
    ["pending", "En attente"],
    ["confirmed", "Confirmées"],
    ["rejected", "Refusées"],
    ["all", "Toutes"],
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0057B8]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
            Réservations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Confirmez ou refusez les demandes.
          </p>
        </div>

        <button
          type="button"
          onClick={loadBookings}
          className="rounded-2xl bg-white p-3 text-slate-600 shadow-sm ring-1 ring-slate-200"
          aria-label="Actualiser"
        >
          <RefreshCw size={18} />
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

      <section className="mt-5 rounded-[22px] border border-white/80 bg-white/80 p-3 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Salle, utilisateur, motif..."
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#0057B8]"
          />
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <div className="flex shrink-0 items-center gap-2 pr-1 text-xs font-semibold text-slate-500">
            <Filter size={15} />
          </div>

          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
                filter === value
                  ? "bg-[#0057B8] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : filteredBookings.length === 0 ? (
          <p className="rounded-2xl bg-white/70 p-5 text-sm text-slate-500">
            Aucune réservation dans cette catégorie.
          </p>
        ) : (
          filteredBookings.map((booking) => (
            <article
              key={booking.id}
              className="rounded-[22px] border border-white/80 bg-white/80 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-slate-950">
                    {booking.rooms?.name ?? "Salle inconnue"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {booking.profiles?.full_name ?? "Utilisateur ESST"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.profiles?.email ?? ""}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[booking.status]}`}
                >
                  {statusLabel[booking.status]}
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-700">
                  {formatDate(booking.starts_at)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  jusqu’au {formatDate(booking.ends_at)}
                </p>
                <p className="mt-2 text-sm text-slate-600">{booking.reason}</p>
              </div>

              {booking.status === "pending" && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateStatus(booking.id, "rejected")}
                    className="flex items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
                  >
                    <X size={17} />
                    Refuser
                  </button>

                  <button
                    type="button"
                    onClick={() => updateStatus(booking.id, "confirmed")}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#0057B8] px-4 py-3 text-sm font-semibold text-white"
                  >
                    <Check size={17} />
                    Confirmer
                  </button>
                </div>
              )}

              {booking.status !== "pending" && (
                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Clock3 size={15} />
                  Demande traitée
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default AdminBookings;