import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CalendarCheck2,
  DoorOpen,
  Package,
  TrendingUp,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function Statistics() {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [annexes, setAnnexes] = useState([]);
  const [bookingAnnexes, setBookingAnnexes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStatistics() {
      const [roomsResult, bookingsResult, annexesResult, linksResult] =
        await Promise.all([
          supabase.from("rooms").select("id, name, status"),
          supabase.from("bookings").select("id, room_id, status, starts_at, ends_at"),
          supabase.from("annexes").select("id, name, total_quantity, status"),
          supabase.from("booking_annexes").select("booking_id, annex_id, quantity"),
        ]);

      if (
        roomsResult.error ||
        bookingsResult.error ||
        annexesResult.error ||
        linksResult.error
      ) {
        console.error({
          rooms: roomsResult.error,
          bookings: bookingsResult.error,
          annexes: annexesResult.error,
          links: linksResult.error,
        });
        setError("Impossible de charger les statistiques.");
        setLoading(false);
        return;
      }

      setRooms(roomsResult.data ?? []);
      setBookings(bookingsResult.data ?? []);
      setAnnexes(annexesResult.data ?? []);
      setBookingAnnexes(linksResult.data ?? []);
      setLoading(false);
    }

    loadStatistics();
  }, []);

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "confirmed"
  );

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "pending"
  );

  const roomRanking = useMemo(() => {
    const counts = {};

    confirmedBookings.forEach((booking) => {
      counts[booking.room_id] = (counts[booking.room_id] ?? 0) + 1;
    });

    return rooms
      .map((room) => ({
        ...room,
        count: counts[room.id] ?? 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [confirmedBookings, rooms]);

  const annexRanking = useMemo(() => {
    const counts = {};

    bookingAnnexes.forEach((link) => {
      counts[link.annex_id] = (counts[link.annex_id] ?? 0) + link.quantity;
    });

    return annexes
      .map((annex) => ({
        ...annex,
        used: counts[annex.id] ?? 0,
      }))
      .sort((a, b) => b.used - a.used);
  }, [annexes, bookingAnnexes]);

  const totalHours = confirmedBookings.reduce((total, booking) => {
    const start = new Date(booking.starts_at);
    const end = new Date(booking.ends_at);
    return total + Math.max(0, (end - start) / 3600000);
  }, 0);

  const cards = [
    {
      label: "Salles actives",
      value: rooms.filter((room) => room.status === "active").length,
      icon: DoorOpen,
      style: "bg-[#EAF3FF] text-[#0057B8]",
    },
    {
      label: "Confirmées",
      value: confirmedBookings.length,
      icon: CalendarCheck2,
      style: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "En attente",
      value: pendingBookings.length,
      icon: TrendingUp,
      style: "bg-amber-50 text-amber-600",
    },
    {
      label: "Heures réservées",
      value: Math.round(totalHours),
      icon: BarChart3,
      style: "bg-violet-50 text-violet-600",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <header>
        <p className="text-sm font-semibold text-[#0057B8]">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
          Statistiques
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Calculées uniquement à partir des données Supabase.
        </p>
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

      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <article className="rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <DoorOpen size={19} className="text-[#0057B8]" />
            <h2 className="font-bold text-slate-950">
              Salles les plus réservées
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {roomRanking.slice(0, 5).map((room, index) => (
              <div key={room.id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3FF] text-xs font-bold text-[#0057B8]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold text-slate-700">
                      {room.name}
                    </span>
                    <span className="font-bold text-slate-950">{room.count}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0057B8]"
                      style={{
                        width: `${roomRanking[0]?.count
                          ? (room.count / roomRanking[0].count) * 100
                          : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <Package size={19} className="text-violet-600" />
            <h2 className="font-bold text-slate-950">
              Annexes les plus demandées
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {annexRanking.slice(0, 5).map((annex, index) => (
              <div key={annex.id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-600">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold text-slate-700">
                      {annex.name}
                    </span>
                    <span className="font-bold text-slate-950">{annex.used}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-violet-500"
                      style={{
                        width: `${annexRanking[0]?.used
                          ? (annex.used / annexRanking[0].used) * 100
                          : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

export default Statistics;