import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  Clock3,
  DoorOpen,
  Package,
  RefreshCw,
  Users,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [annexes, setAnnexes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    const [roomsResult, bookingsResult, annexesResult] = await Promise.all([
      supabase
        .from("rooms")
        .select("id, name, capacity, status")
        .order("capacity", { ascending: false }),

      supabase
        .from("bookings")
        .select(`
          id,
          starts_at,
          ends_at,
          reason,
          status,
          created_at,
          rooms ( id, name ),
          profiles:user_id ( id, full_name, email )
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("annexes")
        .select("id, name, total_quantity, status")
        .order("name"),
    ]);

    if (roomsResult.error || bookingsResult.error || annexesResult.error) {
      console.error({
        rooms: roomsResult.error,
        bookings: bookingsResult.error,
        annexes: annexesResult.error,
      });
      setError("Impossible de charger le tableau de bord.");
      setLoading(false);
      return;
    }

    setRooms(roomsResult.data ?? []);
    setBookings(bookingsResult.data ?? []);
    setAnnexes(annexesResult.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const now = new Date();

  const pendingBookings = useMemo(
    () => bookings.filter((booking) => booking.status === "pending"),
    [bookings]
  );

  const activeRooms = useMemo(
    () => rooms.filter((room) => room.status === "active"),
    [rooms]
  );

  const occupiedRoomIds = useMemo(
    () =>
      new Set(
        bookings
          .filter((booking) => {
            if (booking.status !== "confirmed") return false;
            const start = new Date(booking.starts_at);
            const end = new Date(booking.ends_at);
            return start <= now && now < end;
          })
          .map((booking) => booking.rooms?.id)
          .filter(Boolean)
      ),
    [bookings]
  );

  const availableRooms = activeRooms.filter(
    (room) => !occupiedRoomIds.has(room.id)
  );

  const occupiedRooms = activeRooms.filter((room) =>
    occupiedRoomIds.has(room.id)
  );

  const totalAnnexStock = annexes
    .filter((annex) => annex.status === "active")
    .reduce((total, annex) => total + annex.total_quantity, 0);

  const cards = [
    {
      label: "Disponibles",
      value: availableRooms.length,
      icon: DoorOpen,
      style: "bg-[#EAF3FF] text-[#0057B8]",
    },
    {
      label: "Occupées",
      value: occupiedRooms.length,
      icon: Users,
      style: "bg-rose-50 text-rose-600",
    },
    {
      label: "En attente",
      value: pendingBookings.length,
      icon: Clock3,
      style: "bg-amber-50 text-amber-600",
    },
    {
      label: "Stock annexes",
      value: totalAnnexStock,
      icon: Package,
      style: "bg-violet-50 text-violet-600",
    },
  ];

  function formatDateTime(value) {
    const date = new Date(value);
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0057B8]">
            Tableau de bord
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
            Vue générale
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Données réelles de la plateforme.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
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

      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, style }) => (
          <article
            key={label}
            className="rounded-[20px] border border-white/80 bg-white/80 p-4 shadow-sm"
          >
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${style}`}>
              <Icon size={17} />
            </div>
            <p className="mt-3 text-xl font-bold text-slate-950">
              {loading ? "…" : value}
            </p>
            <p className="text-xs font-semibold text-slate-600">{label}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <article className="rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-amber-600">À traiter</p>
              <h2 className="text-lg font-bold text-slate-950">
                Réservations en attente
              </h2>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              {pendingBookings.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {!loading && pendingBookings.length === 0 && (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">
                Aucune réservation en attente.
              </p>
            )}

            {pendingBookings.slice(0, 5).map((booking) => (
              <div
                key={booking.id}
                className="rounded-2xl border border-slate-100 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-950">
                      {booking.rooms?.name ?? "Salle inconnue"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {booking.profiles?.full_name ?? "Utilisateur ESST"}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {formatDateTime(booking.starts_at)} →{" "}
                      {formatDateTime(booking.ends_at)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {booking.reason}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    En attente
                  </span>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm sm:p-5">
          <p className="text-sm font-semibold text-[#0057B8]">Occupation</p>
          <h2 className="text-lg font-bold text-slate-950">
            Salles maintenant
          </h2>

          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-2xl font-bold text-emerald-700">
                {availableRooms.length}
              </p>
              <p className="text-sm font-semibold text-emerald-700">
                salles disponibles
              </p>
            </div>

            <div className="rounded-2xl bg-rose-50 p-4">
              <p className="text-2xl font-bold text-rose-700">
                {occupiedRooms.length}
              </p>
              <p className="text-sm font-semibold text-rose-700">
                salles occupées
              </p>
            </div>

            <div className="rounded-2xl bg-[#EAF3FF] p-4">
              <div className="flex items-center gap-2">
                <CalendarCheck2 size={18} className="text-[#0057B8]" />
                <p className="font-semibold text-[#0057B8]">
                  {bookings.filter((b) => b.status === "confirmed").length} confirmées
                </p>
              </div>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

export default Dashboard;