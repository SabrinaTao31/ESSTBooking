import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarCheck,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  Package,
} from "lucide-react";
import { supabase } from "../lib/supabase";

function AdminLayout() {
  const navigate = useNavigate();

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erreur de déconnexion :", error);
      return;
    }

    navigate("/");
  }

  const navItems = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Réservations",
      path: "/admin/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Salles",
      path: "/admin/rooms",
      icon: DoorOpen,
    },
    {
      label: "Annexes",
      path: "/admin/annexes",
      icon: Package,
    },
    {
      label: "Statistiques",
      path: "/admin/statistics",
      icon: BarChart3,
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f5f7ff]">
      <div className="pointer-events-none fixed -left-40 top-20 h-96 w-96 rounded-full bg-blue-300/25 blur-3xl" />
      <div className="pointer-events-none fixed -right-40 top-[-100px] h-[420px] w-[420px] rounded-full bg-violet-300/25 blur-3xl" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 flex-col border-r border-white/70 bg-white/80 px-5 py-6 shadow-[20px_0_60px_rgba(0,87,184,0.06)] backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0057B8] text-white shadow-lg shadow-blue-900/15">
              <DoorOpen size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-950">
                ESSTBooking
              </h1>

              <p className="text-xs text-slate-500">
                Administration
              </p>
            </div>
          </div>

          <p className="mt-10 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Gestion
          </p>

          <nav className="mt-3 space-y-2">
            {navItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#0057B8] text-white shadow-lg shadow-blue-900/15"
                      : "text-slate-600 hover:bg-[#EAF3FF] hover:text-[#0057B8]"
                  }`
                }
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-auto flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
          >
            <LogOut size={19} />
            Déconnexion
          </button>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-white/70 bg-white/60 px-5 py-4 backdrop-blur-xl lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0057B8]">
                Espace administrateur
              </p>

              <h2 className="mt-1 font-bold text-slate-950">
                Gestion ESSTBooking
              </h2>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/80 px-3 py-2 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0057B8] font-bold text-white">
                Y
              </div>

              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-950">
                  Yasmine
                </p>

                <p className="text-xs text-slate-500">
                  Administratrice
                </p>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </section>
      </div>
    </div>
  );
}

export default AdminLayout;