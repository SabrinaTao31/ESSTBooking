import { useEffect, useState } from "react";
import { Bell, CalendarCheck2, Clock3, XCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadNotifications() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) { setError("Votre session a expiré."); setLoading(false); return; }

      const { data, error: loadError } = await supabase
        .from("bookings")
        .select(`id, status, starts_at, updated_at, created_at, admin_comment, rooms ( name )`)
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (loadError) { console.error(loadError); setError("Impossible de charger les notifications."); setLoading(false); return; }

      setNotifications((data ?? []).map((booking) => {
        const roomName = booking.rooms?.name ?? "Votre salle";
        if (booking.status === "confirmed") return { id: booking.id, title: "Réservation confirmée", text: `${roomName} a été confirmée par l’administration.`, date: booking.updated_at, icon: CalendarCheck2, style: "bg-emerald-50 text-emerald-700" };
        if (booking.status === "rejected") return { id: booking.id, title: "Réservation refusée", text: booking.admin_comment || `${roomName} n’a pas été acceptée par l’administration.`, date: booking.updated_at, icon: XCircle, style: "bg-rose-50 text-rose-700" };
        if (booking.status === "cancelled") return { id: booking.id, title: "Réservation annulée", text: `Votre demande pour ${roomName} a été annulée.`, date: booking.updated_at, icon: XCircle, style: "bg-slate-100 text-slate-600" };
        return { id: booking.id, title: "Demande envoyée", text: `Votre demande pour ${roomName} attend une validation.`, date: booking.created_at, icon: Clock3, style: "bg-amber-50 text-amber-700" };
      }));
      setLoading(false);
    }
    loadNotifications();
  }, []);

  const formatDate = (value) => new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

  return (
    <div className="mx-auto max-w-3xl">
      <header>
        <p className="text-sm font-semibold text-[#0057B8]">Espace utilisateur</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">Retrouvez les changements de statut de vos réservations.</p>
      </header>

      {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="mt-5 space-y-3">
        {loading ? <p className="text-sm text-slate-500">Chargement…</p> : notifications.length === 0 ? (
          <div className="rounded-[22px] bg-white/75 p-6 text-center shadow-sm">
            <Bell className="mx-auto text-slate-400" />
            <p className="mt-3 font-semibold text-slate-700">Aucune notification</p>
          </div>
        ) : notifications.map((notification) => {
          const Icon = notification.icon;
          return (
            <article key={notification.id} className="flex gap-3 rounded-[22px] border border-white/80 bg-white/80 p-4 shadow-sm">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${notification.style}`}><Icon size={19} /></div>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-950">{notification.title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{notification.text}</p>
                <p className="mt-2 text-xs font-medium text-slate-400">{formatDate(notification.date)}</p>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default Notifications;