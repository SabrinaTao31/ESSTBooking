import BottomSheet from "../../components/BottomSheet";
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  DoorOpen,
  Pencil,
  Plus,
  Power,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

const emptyForm = {
  name: "",
  capacity: "",
  description: "",
  equipmentIds: [],
};

const DEFAULT_FIXED_EQUIPMENT_NAMES = new Set([
  "Tableau + feutres",
  "Climatisation",
  "Écran mural",
  "Prises électriques",
  "Estrade",
  "Vidéoprojecteur fixé au plafond",
]);

function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [fixedEquipments, setFixedEquipments] = useState([]);
  const [roomEquipmentLinks, setRoomEquipmentLinks] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingRoom, setEditingRoom] = useState(null);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);

  const [isEquipmentFormOpen, setIsEquipmentFormOpen] =
    useState(false);
  const [newEquipmentName, setNewEquipmentName] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingEquipmentId, setDeletingEquipmentId] =
    useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    const [roomsResult, equipmentsResult, linksResult] =
      await Promise.all([
        supabase
          .from("rooms")
          .select("*")
          .order("capacity", { ascending: false }),

        supabase
          .from("fixed_equipments")
          .select("*")
          .order("name"),

        supabase
          .from("room_fixed_equipments")
          .select("room_id, fixed_equipment_id"),
      ]);

    if (
      roomsResult.error ||
      equipmentsResult.error ||
      linksResult.error
    ) {
      console.error({
        rooms: roomsResult.error,
        equipments: equipmentsResult.error,
        links: linksResult.error,
      });

      setError("Impossible de charger les données.");
      setLoading(false);
      return;
    }

    setRooms(roomsResult.data ?? []);
    setFixedEquipments(equipmentsResult.data ?? []);
    setRoomEquipmentLinks(linksResult.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const equipmentNamesById = useMemo(
    () =>
      Object.fromEntries(
        fixedEquipments.map((equipment) => [
          equipment.id,
          equipment.name,
        ])
      ),
    [fixedEquipments]
  );

  function getRoomEquipmentIds(roomId) {
    return roomEquipmentLinks
      .filter((link) => link.room_id === roomId)
      .map((link) => link.fixed_equipment_id);
  }

  function getRoomEquipmentNames(roomId) {
    return getRoomEquipmentIds(roomId)
      .map((id) => equipmentNamesById[id])
      .filter(Boolean);
  }

  function openCreateModal() {
    setEditingRoom(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setIsRoomModalOpen(true);
  }

  function openEditModal(room) {
    setEditingRoom(room);

    setForm({
      name: room.name,
      capacity: String(room.capacity),
      description: room.description ?? "",
      equipmentIds: getRoomEquipmentIds(room.id),
    });

    setError("");
    setMessage("");
    setIsRoomModalOpen(true);
  }

  function closeRoomModal() {
    if (saving) return;

    setIsRoomModalOpen(false);
    setEditingRoom(null);
    setForm(emptyForm);
    setIsEquipmentFormOpen(false);
    setNewEquipmentName("");
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function toggleEquipment(equipmentId) {
    setForm((current) => ({
      ...current,
      equipmentIds: current.equipmentIds.includes(equipmentId)
        ? current.equipmentIds.filter((id) => id !== equipmentId)
        : [...current.equipmentIds, equipmentId],
    }));
  }

  async function verifyAdmin() {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    console.log("Utilisateur connecté :", user);
    console.log("Erreur Auth :", userError);

    if (userError) {
      throw userError;
    }

    if (!user) {
      throw new Error(
        "Aucun utilisateur connecté. Déconnecte-toi puis reconnecte-toi."
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, role")
      .eq("id", user.id)
      .single();

    console.log("Profil connecté :", profile);
    console.log("Erreur profil :", profileError);

    if (profileError) {
      throw profileError;
    }

    if (profile.role !== "admin") {
      throw new Error(
        `Le compte ${profile.email} n'a pas le rôle administrateur.`
      );
    }

    return user;
  }

  async function handleAddFixedEquipment() {
    const cleanName = newEquipmentName.trim();

    if (!cleanName) {
      setError("Indique le nom de l’équipement.");
      return;
    }

    setError("");

    try {
      await verifyAdmin();

      const { data, error: insertError } = await supabase
        .from("fixed_equipments")
        .insert({ name: cleanName })
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      setFixedEquipments((current) =>
        [...current, data].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );

      setForm((current) => ({
        ...current,
        equipmentIds: [...current.equipmentIds, data.id],
      }));

      setNewEquipmentName("");
      setIsEquipmentFormOpen(false);
    } catch (caughtError) {
      console.error(
        "Erreur ajout équipement fixe :",
        caughtError
      );

      setError(
        caughtError?.message ??
          "Impossible d’ajouter cet équipement."
      );
    }
  }

  async function deleteFixedEquipment(equipment) {
    if (DEFAULT_FIXED_EQUIPMENT_NAMES.has(equipment.name)) {
      setError(
        "Les équipements fixes par défaut ne peuvent pas être supprimés."
      );
      return;
    }

    const confirmed = window.confirm(
      `Supprimer définitivement l’équipement « ${equipment.name} » ? Il sera également retiré de toutes les salles.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingEquipmentId(equipment.id);

    try {
      await verifyAdmin();

      const { error: deleteLinksError } = await supabase
        .from("room_fixed_equipments")
        .delete()
        .eq("fixed_equipment_id", equipment.id);

      if (deleteLinksError) {
        throw deleteLinksError;
      }

      const { error: deleteEquipmentError } = await supabase
        .from("fixed_equipments")
        .delete()
        .eq("id", equipment.id);

      if (deleteEquipmentError) {
        throw deleteEquipmentError;
      }

      setFixedEquipments((current) =>
        current.filter((item) => item.id !== equipment.id)
      );

      setRoomEquipmentLinks((current) =>
        current.filter(
          (link) => link.fixed_equipment_id !== equipment.id
        )
      );

      setForm((current) => ({
        ...current,
        equipmentIds: current.equipmentIds.filter(
          (id) => id !== equipment.id
        ),
      }));

      setMessage(`L’équipement « ${equipment.name} » a été supprimé.`);
    } catch (caughtError) {
      console.error(
        "Erreur suppression équipement fixe :",
        caughtError
      );

      setError(
        caughtError?.message ??
          "Impossible de supprimer cet équipement."
      );
    } finally {
      setDeletingEquipmentId(null);
    }
  }

  async function replaceRoomEquipments(roomId, equipmentIds) {
    const { error: deleteLinksError } = await supabase
      .from("room_fixed_equipments")
      .delete()
      .eq("room_id", roomId);

    if (deleteLinksError) {
      throw deleteLinksError;
    }

    if (equipmentIds.length === 0) {
      return;
    }

    const links = equipmentIds.map((equipmentId) => ({
      room_id: roomId,
      fixed_equipment_id: equipmentId,
    }));

    const { error: insertLinksError } = await supabase
      .from("room_fixed_equipments")
      .insert(links);

    if (insertLinksError) {
      throw insertLinksError;
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const cleanName = form.name.trim();
    const numericCapacity = Number(form.capacity);

    if (!cleanName) {
      setError("Le nom de la salle est obligatoire.");
      return;
    }

    if (!numericCapacity || numericCapacity < 1) {
      setError("La capacité doit être supérieure à zéro.");
      return;
    }

    setSaving(true);

    try {
      await verifyAdmin();

      if (editingRoom) {
        const { error: updateError } = await supabase
          .from("rooms")
          .update({
            name: cleanName,
            capacity: numericCapacity,
            description: form.description.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingRoom.id);

        if (updateError) {
          throw updateError;
        }

        await replaceRoomEquipments(
          editingRoom.id,
          form.equipmentIds
        );

        setMessage("La salle a été modifiée.");
      } else {
        const { data: createdRoom, error: createError } =
          await supabase
            .from("rooms")
            .insert({
              name: cleanName,
              capacity: numericCapacity,
              description: form.description.trim() || null,
              status: "active",
            })
            .select()
            .single();

        if (createError) {
          throw createError;
        }

        await replaceRoomEquipments(
          createdRoom.id,
          form.equipmentIds
        );

        setMessage("La salle a été créée.");
      }

      setIsRoomModalOpen(false);
      setEditingRoom(null);
      setForm(emptyForm);
      setIsEquipmentFormOpen(false);
      setNewEquipmentName("");

      await loadData();
    } catch (caughtError) {
      console.error("Erreur Supabase :", caughtError);

      setError(
        caughtError?.message ||
          caughtError?.details ||
          (editingRoom
            ? "Impossible de modifier la salle."
            : "Impossible de créer la salle.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleRoomStatus(room) {
    setError("");
    setMessage("");

    try {
      await verifyAdmin();

      const nextStatus =
        room.status === "active" ? "disabled" : "active";

      const { error: updateError } = await supabase
        .from("rooms")
        .update({
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", room.id);

      if (updateError) {
        throw updateError;
      }

      setMessage(
        nextStatus === "active"
          ? "Salle réactivée."
          : "Salle désactivée."
      );

      await loadData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError?.message ||
          "Impossible de modifier le statut."
      );
    }
  }

  async function deleteRoom(room) {
    const confirmed = window.confirm(
      `Supprimer définitivement « ${room.name} » ?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await verifyAdmin();

      const { error: deleteError } = await supabase
        .from("rooms")
        .delete()
        .eq("id", room.id);

      if (deleteError) {
        throw deleteError;
      }

      setMessage("La salle a été supprimée.");
      await loadData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError?.message ||
          "Impossible de supprimer la salle. Elle possède peut-être déjà des réservations."
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0057B8]">
            Administration
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-950">
            Gestion des salles
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Les salles enregistrées ici apparaîtront ensuite côté
            utilisateur.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0057B8] px-5 py-3 font-semibold text-white shadow-lg shadow-blue-900/10 transition hover:bg-[#00489A]"
        >
          <Plus size={19} />
          Nouvelle salle
        </button>
      </header>

      {error && (
        <div className="mt-5 flex items-start justify-between rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>

          <button type="button" onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {message && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <Check size={17} />
          {message}
        </div>
      )}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-950">
            Salles enregistrées
          </h2>

          <span className="rounded-full bg-[#EAF3FF] px-3 py-1 text-xs font-semibold text-[#0057B8]">
            {rooms.length} salle{rooms.length > 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">
            Chargement…
          </p>
        ) : rooms.length === 0 ? (
          <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-white/60 p-10 text-center">
            <DoorOpen className="mx-auto text-slate-400" />

            <p className="mt-3 font-semibold text-slate-700">
              Aucune salle enregistrée
            </p>

            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 rounded-xl bg-[#0057B8] px-4 py-2 text-sm font-semibold text-white"
            >
              Créer la première salle
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rooms.map((room) => {
              const active = room.status === "active";
              const equipments =
                getRoomEquipmentNames(room.id);

              return (
                <article
                  key={room.id}
                  className="rounded-[24px] border border-white/80 bg-white/80 p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-950">
                        {room.name}
                      </h3>

                      <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                        <Users size={16} />
                        {room.capacity} places
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {active ? "Active" : "Désactivée"}
                    </span>
                  </div>

                  {room.description && (
                    <p className="mt-4 text-sm text-slate-500">
                      {room.description}
                    </p>
                  )}

                  <div className="mt-4 flex min-h-8 flex-wrap gap-2">
                    {equipments.length === 0 ? (
                      <span className="text-xs text-slate-400">
                        Aucun équipement fixe
                      </span>
                    ) : (
                      equipments.map((equipment) => (
                        <span
                          key={equipment}
                          className="rounded-full bg-[#EAF3FF] px-3 py-1.5 text-xs font-medium text-[#0057B8]"
                        >
                          {equipment}
                        </span>
                      ))
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(room)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#EAF3FF] px-3 py-2.5 text-sm font-semibold text-[#0057B8]"
                    >
                      <Pencil size={16} />
                      Modifier
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleRoomStatus(room)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700"
                    >
                      <Power size={16} />
                      {active ? "Désactiver" : "Réactiver"}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteRoom(room)}
                      className="flex items-center justify-center rounded-xl bg-red-50 px-3 py-2.5 text-red-600"
                      aria-label={`Supprimer ${room.name}`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {isRoomModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/35 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRoomModal();
            }
          }}
        >
          <section className="max-h-[92vh] w-full overflow-y-auto rounded-t-[30px] bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-[30px] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0057B8]">
                  Administration
                </p>

                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {editingRoom
                    ? "Modifier la salle"
                    : "Nouvelle salle"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeRoomModal}
                className="rounded-full bg-slate-100 p-2 text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Nom
                  </label>

                  <input
                    value={form.name}
                    onChange={(event) =>
                      updateForm("name", event.target.value)
                    }
                    placeholder="Exemple : Salle A01"
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8] focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Capacité
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={(event) =>
                      updateForm(
                        "capacity",
                        event.target.value
                      )
                    }
                    placeholder="Exemple : 40"
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8] focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(event) =>
                    updateForm(
                      "description",
                      event.target.value
                    )
                  }
                  placeholder="Description facultative"
                  className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#0057B8] focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold text-slate-700">
                    Équipements fixes
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setIsEquipmentFormOpen(true)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EAF3FF] px-3 py-2 text-xs font-semibold text-[#0057B8]"
                  >
                    <Plus size={15} />
                    Ajouter
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {fixedEquipments.map((equipment) => {
                    const selected =
                      form.equipmentIds.includes(equipment.id);
                    const isDefaultEquipment =
                      DEFAULT_FIXED_EQUIPMENT_NAMES.has(
                        equipment.name
                      );
                    const isDeleting =
                      deletingEquipmentId === equipment.id;

                    return (
                      <div
                        key={equipment.id}
                        className={`inline-flex items-center overflow-hidden rounded-full text-sm font-semibold transition ${
                          selected
                            ? "bg-[#0057B8] text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            toggleEquipment(equipment.id)
                          }
                          disabled={isDeleting}
                          className="px-4 py-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {equipment.name}
                        </button>

                        {!isDefaultEquipment && (
                          <button
                            type="button"
                            onClick={() =>
                              deleteFixedEquipment(equipment)
                            }
                            disabled={isDeleting}
                            className={`mr-1 flex h-7 w-7 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                              selected
                                ? "bg-white/15 text-white hover:bg-white/25"
                                : "bg-white text-red-500 shadow-sm hover:bg-red-50"
                            }`}
                            aria-label={`Supprimer ${equipment.name}`}
                            title={`Supprimer ${equipment.name}`}
                          >
                            {isDeleting ? (
                              <span className="text-[10px]">…</span>
                            ) : (
                              <X size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isEquipmentFormOpen && (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                    <input
                      value={newEquipmentName}
                      onChange={(event) =>
                        setNewEquipmentName(
                          event.target.value
                        )
                      }
                      placeholder="Nom du nouvel équipement fixe"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none"
                    />

                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={handleAddFixedEquipment}
                        className="flex-1 rounded-xl bg-[#0057B8] px-4 py-3 font-semibold text-white"
                      >
                        Ajouter
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsEquipmentFormOpen(false);
                          setNewEquipmentName("");
                        }}
                        className="rounded-xl bg-white px-4 py-3 font-semibold text-slate-600"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeRoomModal}
                  className="rounded-2xl border border-slate-200 px-5 py-3 font-semibold text-slate-600"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-[#0057B8] px-6 py-3 font-semibold text-white disabled:opacity-60"
                >
                  {saving
                    ? "Enregistrement..."
                    : editingRoom
                      ? "Enregistrer"
                      : "Créer la salle"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Rooms;