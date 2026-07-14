import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Minus,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import RoomCard from "../../components/RoomCard";
import BottomSheet from "../../components/BottomSheet";

function UserRooms() {
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [annexes, setAnnexes] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("capacity-desc");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [reservationDate, setReservationDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [reason, setReason] = useState("");
  const [annexQuantities, setAnnexQuantities] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    const [roomsResult, annexesResult] = await Promise.all([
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
        .from("annexes")
        .select(`
          id,
          name,
          description,
          total_quantity,
          status
        `)
        .eq("status", "active")
        .order("name"),
    ]);

    if (roomsResult.error || annexesResult.error) {
      console.error({
        rooms: roomsResult.error,
        annexes: annexesResult.error,
      });

      setError("Impossible de charger les salles.");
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
    setAnnexes(annexesResult.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredRooms = useMemo(() => {
    let result = [...rooms];

    if (searchTerm.trim()) {
      const search = searchTerm.trim().toLowerCase();

      result = result.filter((room) => {
        const equipmentsText = room.equipments.join(" ").toLowerCase();

        return (
          room.name.toLowerCase().includes(search) ||
          equipmentsText.includes(search)
        );
      });
    }

    result.sort((firstRoom, secondRoom) => {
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

    return result;
  }, [rooms, searchTerm, sortOption]);

  function openReservationModal(room) {
    setSelectedRoom(room);
    setReservationDate("");
    setStartTime("");
    setEndTime("");
    setReason("");
    setAnnexQuantities({});
    setError("");
    setSuccess("");
  }

  function closeReservationModal() {
    if (saving) return;

    setSelectedRoom(null);
    setError("");
    setSuccess("");
  }

  function changeAnnexQuantity(annex, difference) {
    setAnnexQuantities((current) => {
      const currentQuantity = current[annex.id] ?? 0;

      const nextQuantity = Math.min(
        annex.total_quantity,
        Math.max(0, currentQuantity + difference)
      );

      return {
        ...current,
        [annex.id]: nextQuantity,
      };
    });
  }

  async function checkRoomConflict(startsAt, endsAt) {
    const { data, error: conflictError } = await supabase
      .from("bookings")
      .select("id")
      .eq("room_id", selectedRoom.id)
      .eq("status", "confirmed")
      .lt("starts_at", endsAt)
      .gt("ends_at", startsAt)
      .limit(1);

    if (conflictError) {
      throw conflictError;
    }

    return (data ?? []).length > 0;
  }

  function getTodayDate() {
    const today = new Date();
    const timezoneOffset = today.getTimezoneOffset() * 60000;

    return new Date(today.getTime() - timezoneOffset)
      .toISOString()
      .split("T")[0];
  }

  async function handleReservation(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedRoom) {
      setError("Aucune salle sélectionnée.");
      return;
    }

    if (!reservationDate || !startTime || !endTime || !reason.trim()) {
      setError("Remplissez la date, les horaires et le motif.");
      return;
    }

    if (startTime < "08:00" || startTime > "20:00") {
      setError("L’heure de début doit être comprise entre 08:00 et 20:00.");
      return;
    }

    if (endTime < "08:00" || endTime > "20:00") {
      setError("L’heure de fin doit être comprise entre 08:00 et 20:00.");
      return;
    }

    if (endTime <= startTime) {
      setError("L’heure de fin doit être après l’heure de début.");
      return;
    }

    const startsAtDate = new Date(`${reservationDate}T${startTime}:00`);
    const endsAtDate = new Date(`${reservationDate}T${endTime}:00`);

    if (
      Number.isNaN(startsAtDate.getTime()) ||
      Number.isNaN(endsAtDate.getTime())
    ) {
      setError("La date ou les horaires sont invalides.");
      return;
    }

    if (startsAtDate <= new Date()) {
      setError("Vous ne pouvez pas réserver dans le passé.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error(
          "Votre session a expiré. Déconnectez-vous puis reconnectez-vous."
        );
      }

      const startsAt = startsAtDate.toISOString();
      const endsAt = endsAtDate.toISOString();

      const hasConflict = await checkRoomConflict(startsAt, endsAt);

      if (hasConflict) {
        throw new Error(
          "Cette salle est déjà réservée pendant ce créneau."
        );
      }

      const selectedAnnexes = annexes
        .map((annex) => ({
          annex,
          quantity: annexQuantities[annex.id] ?? 0,
        }))
        .filter(({ quantity }) => quantity > 0);

      const invalidAnnex = selectedAnnexes.find(
        ({ annex, quantity }) => quantity > annex.total_quantity
      );

      if (invalidAnnex) {
        throw new Error(
          `Le stock disponible pour « ${invalidAnnex.annex.name} » est insuffisant.`
        );
      }

      const { data: createdBooking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          user_id: user.id,
          room_id: selectedRoom.id,
          starts_at: startsAt,
          ends_at: endsAt,
          reason: reason.trim(),
          status: "pending",
        })
        .select("id")
        .single();

      if (bookingError) {
        throw bookingError;
      }

      if (selectedAnnexes.length > 0) {
        const rows = selectedAnnexes.map(({ annex, quantity }) => ({
          booking_id: createdBooking.id,
          annex_id: annex.id,
          quantity,
        }));

        const { error: annexInsertError } = await supabase
          .from("booking_annexes")
          .insert(rows);

        if (annexInsertError) {
          await supabase
            .from("bookings")
            .delete()
            .eq("id", createdBooking.id);

          throw annexInsertError;
        }
      }

      setSuccess("Votre demande de réservation a bien été envoyée.");

      setReservationDate("");
      setStartTime("");
      setEndTime("");
      setReason("");
      setAnnexQuantities({});

      window.setTimeout(() => {
        setSelectedRoom(null);
        navigate("/user/bookings");
      }, 1000);
    } catch (caughtError) {
      console.error("Erreur réservation complète :", caughtError);

      setError(
        caughtError?.message ||
          caughtError?.details ||
          "La réservation n’a pas pu être envoyée."
      );
    } finally {
      setSaving(false);
    }
  }

  const sortOptions = [
    {
      value: "capacity-desc",
      label: "Plus grande capacité",
    },
    {
      value: "capacity-asc",
      label: "Plus petite capacité",
    },
    {
      value: "name-asc",
      label: "Nom A → Z",
    },
    {
      value: "name-desc",
      label: "Nom Z → A",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <header>
        <p className="text-sm font-semibold text-[#0057B8]">
          ESSTBooking
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
          Salles disponibles
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Recherchez une salle puis envoyez votre demande.
        </p>
      </header>

      {error && !selectedRoom && (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="relative mt-5 rounded-[22px] border border-white/80 bg-white/80 p-3 shadow-sm">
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
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#0057B8]"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            setShowSortMenu((current) => !current)
          }
          className="mt-2 flex h-11 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal size={16} />
            Trier les salles
          </span>

          <ChevronDown
            size={17}
            className={`transition ${
              showSortMenu ? "rotate-180" : ""
            }`}
          />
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

      <div className="mt-5 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-600">
          {filteredRooms.length} salle
          {filteredRooms.length > 1 ? "s" : ""}
        </p>
      </div>

      {loading ? (
        <p className="mt-5 text-sm text-slate-500">
          Chargement des salles…
        </p>
      ) : filteredRooms.length === 0 ? (
        <div className="mt-5 rounded-[22px] bg-white/70 p-6 text-center">
          <p className="font-semibold text-slate-700">
            Aucune salle disponible
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Modifiez votre recherche ou réessayez plus tard.
          </p>
        </div>
      ) : (
        <section className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              name={room.name}
              capacity={room.capacity}
              status={room.status}
              equipments={room.equipments}
              onReserve={() => openReservationModal(room)}
            />
          ))}
        </section>
      )}

      <BottomSheet
        open={Boolean(selectedRoom)}
        onClose={closeReservationModal}
      >
        {selectedRoom && (
          <>
            <div className="flex items-start justify-between gap-4">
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

            <form
              onSubmit={handleReservation}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Date
                </label>

                <input
                  type="date"
                  min={getTodayDate()}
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
                    max="20:00"
                    value={startTime}
                    onChange={(event) =>
                      setStartTime(event.target.value)
                    }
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
                    max="20:00"
                    value={endTime}
                    onChange={(event) =>
                      setEndTime(event.target.value)
                    }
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
                  onChange={(event) =>
                    setReason(event.target.value)
                  }
                  placeholder="Cours, réunion, présentation..."
                  required
                  className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8]"
                />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <Package
                    size={18}
                    className="text-violet-600"
                  />

                  <h3 className="font-semibold text-slate-950">
                    Annexes mobiles
                  </h3>
                </div>

                {annexes.length === 0 ? (
                  <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">
                    Aucune annexe disponible.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {annexes.map((annex) => {
                      const quantity =
                        annexQuantities[annex.id] ?? 0;

                      return (
                        <div
                          key={annex.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-700">
                              {annex.name}
                            </p>

                            <p className="text-xs text-slate-500">
                              Stock : {annex.total_quantity}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                changeAnnexQuantity(annex, -1)
                              }
                              disabled={quantity === 0}
                              className="rounded-xl bg-white p-2 text-slate-600 shadow-sm disabled:opacity-40"
                            >
                              <Minus size={16} />
                            </button>

                            <span className="min-w-5 text-center font-bold text-slate-950">
                              {quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                changeAnnexQuantity(annex, 1)
                              }
                              disabled={
                                quantity >= annex.total_quantity
                              }
                              className="rounded-xl bg-[#0057B8] p-2 text-white disabled:opacity-40"
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#EAF3FF] p-4 text-sm text-[#0057B8]">
                La demande restera en attente jusqu’à sa validation par
                l’administration.
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeReservationModal}
                  className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-600"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-[#0057B8] px-4 py-3 font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Envoi…" : "Réserver"}
                </button>
              </div>
            </form>
          </>
        )}
      </BottomSheet>
    </div>
  );
}

export default UserRooms;