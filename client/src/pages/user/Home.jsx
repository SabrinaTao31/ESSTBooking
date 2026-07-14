import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  ChevronDown,
  Clock3,
  DoorOpen,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import RoomCard from "../../components/RoomCard";
import { supabase } from "../../lib/supabase";

function Home() {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("capacity-desc");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [reservationDate, setReservationDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setError("Vous devez être connecté.");
      setLoading(false);
      return;
    }

    const [roomsResult, bookingsResult] = await Promise.all([
      supabase
        .from("rooms")
        .select(`
          id,
          name,
          capacity,
          description,
          status,
          room_fixed_equipments (
            fixed_equipments (
              id,
              name
            )
          )
        `)
        .eq("status", "active")
        .order("capacity", { ascending: false }),

      supabase
        .from("bookings")
        .select(`
          id,
          room_id,
          starts_at,
          ends_at,
          reason,
          status,
          rooms (
            name
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (roomsResult.error || bookingsResult.error) {
      console.error({
        rooms: roomsResult.error,
        bookings: bookingsResult.error,
      });

      setError("Impossible de charger les données.");
      setLoading(false);
      return;
    }

    const formattedRooms = (roomsResult.data ?? []).map((room) => ({
      id: room.id,
      name: room.name,
      capacity: room.capacity,
      description: room.description,
      status: "Disponible",
      equipments: (room.room_fixed_equipments ?? [])
        .map((link) => link.fixed_equipments?.name)
        .filter(Boolean),
    }));

    setRooms(formattedRooms);
    setBookings(bookingsResult.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const availableRooms = useMemo(() => {
    let result = rooms;

    if (searchTerm.trim()) {
      const normalizedSearch = searchTerm.trim().toLowerCase();

      result = result.filter((room) =>
        room.name.toLowerCase().includes(normalizedSearch)
      );
    }

    return [...result].sort((firstRoom, secondRoom) => {
      switch (sortOption) {
        case "capacity-asc":
          return firstRoom.capacity - secondRoom.capacity;

        case "name-asc":
          return firstRoom.name.localeCompare(secondRoom.name);

        case "name-desc":
          return secondRoom.name.localeCompare(firstRoom.name);

        case "capacity-desc":
        default:
          return secondRoom.capacity - firstRoom.capacity;
      }
    });
  }, [rooms, searchTerm, sortOption]);

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "pending"
  );

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "confirmed"
  );

  const stats = [
    {
      label: "Salles actives",
      value: rooms.length,
      detail: "Dans la base",
      icon: DoorOpen,
      iconStyle: "bg-[#EAF3FF] text-[#0057B8]",
    },
    {
      label: "En attente",
      value: pendingBookings.length,
      detail: "À valider",
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      label: "Confirmées",
      value: confirmedBookings.length,
      detail: "Mes réservations",
      icon: CalendarCheck2,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
  ];

  function openReservationModal(room) {
    setSelectedRoom(room);
    setReservationDate("");
    setStartTime("");
    setEndTime("");
    setReason("");
    setError("");
    setSuccess("");
  }

  function closeReservationModal() {
    if (saving) return;
    setSelectedRoom(null);
  }

  async function handleReservation(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!reservationDate || !startTime || !endTime || !reason.trim()) {
      setError("Remplissez tous les champs.");
      return;
    }

    if (startTime < "08:00" || endTime > "19:00") {
      setError("Les réservations doivent être comprises entre 08:00 et 19:00.");
      return;
    }

    if (endTime <= startTime) {
      setError("L’heure de fin doit être après l’heure de début.");
      return;
    }

    const startsAt = new Date(
      `${reservationDate}T${startTime}:00`
    ).toISOString();

    const endsAt = new Date(
      `${reservationDate}T${endTime}:00`
    ).toISOString();

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setError("Vous devez être connecté.");
      return;
    }

    setSaving(true);

    const { error: insertError } = await supabase
      .from("bookings")
      .insert({
        user_id: user.id,
        room_id: selectedRoom.id,
        starts_at: startsAt,
        ends_at: endsAt,
        reason: reason.trim(),
        status: "pending",
      });

    setSaving(false);

    if (insertError) {
      console.error(insertError);
      setError("La réservation n’a pas pu être créée.");
      return;
    }

    setSuccess("Votre demande a été envoyée et attend la validation.");
    await loadData();

    setTimeout(() => {
      setSelectedRoom(null);
      setSuccess("");
    }, 1500);
  }

  function formatBookingDate(dateValue) {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(dateValue));
  }

  function formatBookingTime(dateValue) {
    return new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateValue));
  }

  const sortOptions = [
    {
      label: "Capacité : plus grande → plus petite",
      value: "capacity-desc",
    },
    {
      label: "Capacité : plus petite → plus grande",
      value: "capacity-asc",
    },
    {
      label: "Nom : A → Z",
      value: "name-asc",
    },
    {
      label: "Nom : Z → A",
      value: "name-desc",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-sm font-semibold text-[#0057B8]">
          Espace utilisateur
        </p>

        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Réservez une salle de l’ESST
        </h1>
      </motion.header>

      {error && !selectedRoom && (
        <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="mt-5 grid grid-cols-3 gap-3">
        {stats.map(({ label, value, detail, icon: Icon, iconStyle }) => (
          <article
            key={label}
            className="rounded-[20px] border border-white/80 bg-white/75 p-4 shadow-sm"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconStyle}`}
            >
              <Icon size={17} />
            </div>

            <p className="mt-3 text-xl font-bold text-slate-950">
              {loading ? "..." : value}
            </p>

            <p className="text-xs font-semibold text-slate-600">
              {label}
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              {detail}
            </p>
          </article>
        ))}
      </section>

      <section className="relative mt-5 rounded-[22px] border border-white/80 bg-white/70 p-3 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Rechercher une salle..."
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#0057B8] focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowSortMenu((current) => !current)}
          className="mt-2 flex h-11 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal size={16} />
            Trier les salles
          </span>

          <ChevronDown size={16} />
        </button>

        {showSortMenu && (
          <div className="absolute left-3 right-3 top-[114px] z-30 rounded-[20px] border border-slate-200 bg-white p-2 shadow-xl">
            {sortOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setSortOption(option.value);
                  setShowSortMenu(false);
                }}
                className={`w-full rounded-2xl px-4 py-3 text-left text-sm ${
                  sortOption === option.value
                    ? "bg-[#EAF3FF] font-semibold text-[#0057B8]"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold text-[#0057B8]">
              Disponibilités
            </p>

            <h2 className="text-2xl font-bold text-slate-950">
              Salles enregistrées
            </h2>
          </div>

          <span className="rounded-full bg-[#EAF3FF] px-3 py-1 text-xs font-semibold text-[#0057B8]">
            {availableRooms.length}
          </span>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">
            Chargement des salles...
          </p>
        ) : availableRooms.length === 0 ? (
          <p className="mt-5 rounded-2xl bg-white/70 p-6 text-sm text-slate-500">
            Aucune salle active n’a encore été créée par l’administration.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {availableRooms.map((room) => (
              <RoomCard
                key={room.id}
                name={room.name}
                capacity={room.capacity}
                status={room.status}
                equipments={room.equipments}
                onReserve={() => openReservationModal(room)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <p className="text-sm font-semibold text-amber-600">
          Suivi réel
        </p>

        <h2 className="text-2xl font-bold text-slate-950">
          Mes demandes en attente
        </h2>

        {pendingBookings.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white/70 p-5 text-sm text-slate-500">
            Vous n’avez aucune demande en attente.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {pendingBookings.map((booking) => (
              <article
                key={booking.id}
                className="rounded-[20px] border border-amber-100 bg-amber-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-950">
                      {booking.rooms?.name ?? "Salle"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-600">
                      {formatBookingDate(booking.starts_at)} ·{" "}
                      {formatBookingTime(booking.starts_at)} →{" "}
                      {formatBookingTime(booking.ends_at)}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {booking.reason}
                    </p>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-amber-600 ring-1 ring-amber-200">
                    En attente
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedRoom && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/40 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReservationModal();
            }
          }}
        >
          <section className="max-h-[92vh] w-full overflow-y-auto rounded-t-[30px] bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-[30px] sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0057B8]">
                  Nouvelle réservation
                </p>

                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {selectedRoom.name}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedRoom.capacity} places
                </p>
              </div>

              <button
                type="button"
                onClick={closeReservationModal}
                className="rounded-full bg-slate-100 p-2 text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {success && (
              <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {success}
              </p>
            )}

            <form onSubmit={handleReservation} className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Date
                </label>

                <input
                  type="date"
                  value={reservationDate}
                  onChange={(event) =>
                    setReservationDate(event.target.value)
                  }
                  required
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Début
                  </label>

                  <input
                    type="time"
                    min="08:00"
                    max="19:00"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Fin
                  </label>

                  <input
                    type="time"
                    min="08:00"
                    max="19:00"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Motif
                </label>

                <textarea
                  rows="3"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Expliquez le motif de la réservation"
                  required
                  className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
                />
              </div>

              <div className="rounded-2xl bg-[#EAF3FF] p-4 text-sm text-[#0057B8]">
                Votre demande sera créée avec le statut « En attente ».
              </div>

              <div className="flex gap-2 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeReservationModal}
                  className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-600"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-2xl bg-[#0057B8] px-4 py-3 font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Envoi..." : "Confirmer"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Home;