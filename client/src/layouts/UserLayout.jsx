import { useEffect, useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Bell,
  CalendarDays,
  DoorOpen,
  Home,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";

function UserLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      label: "Accueil",
      path: "/user/home",
      icon: Home,
    },
    {
      label: "Salles",
      path: "/user/rooms",
      icon: DoorOpen,
    },
    {
      label: "Mes réservations",
      path: "/user/bookings",
      icon: CalendarDays,
    },
  ];

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        navigate("/");
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, email, role, avatar_url")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error(
          "Impossible de charger le profil :",
          profileError
        );
        return;
      }

      setProfile(data);
    }

    loadProfile();
  }, [navigate]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erreur de déconnexion :", error);
      return;
    }

    navigate("/");
  }

  function goToNotifications() {
    navigate("/user/notifications");
  }

  const fullName =
    profile?.full_name?.trim() || "Utilisateur ESST";

  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const roleLabel =
    profile?.role === "admin"
      ? "Administrateur"
      : "Utilisateur";

  function ProfileAvatar({ size = "h-10 w-10" }) {
    if (profile?.avatar_url) {
      return (
        <img
          src={profile.avatar_url}
          alt={`Photo de profil de ${fullName}`}
          className={`${size} rounded-full object-cover ring-2 ring-white`}
        />
      );
    }

    return (
      <div
        className={`flex ${size} items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-500 font-bold text-white`}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f5f7ff]">
      <div className="pointer-events-none fixed -left-40 top-20 h-96 w-96 rounded-full bg-blue-300/30 blur-3xl" />

      <div className="pointer-events-none fixed right-[-140px] top-[-100px] h-[420px] w-[420px] rounded-full bg-violet-300/30 blur-3xl" />

      <div className="pointer-events-none fixed bottom-[-180px] left-1/3 h-[420px] w-[420px] rounded-full bg-cyan-200/25 blur-3xl" />

      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 shrink-0 flex-col border-r border-white/70 bg-white/75 px-5 py-6 shadow-[20px_0_60px_rgba(30,64,175,0.05)] backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/25">
              <DoorOpen size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-950">
                ESSTBooking
              </h1>

              <p className="text-xs text-slate-500">
                ESST · Alger
              </p>
            </div>
          </div>

          <p className="mt-10 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Général
          </p>

          <nav className="mt-3 space-y-2">
            {navItems.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/20"
                      : "text-slate-600 hover:bg-white hover:text-slate-950"
                  }`
                }
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-2">
            <NavLink
              to="/user/notifications"
              className={({ isActive }) =>
                `flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/20"
                    : "text-slate-600 hover:bg-white hover:text-slate-950"
                }`
              }
            >
              <Bell size={19} />
              Notifications
            </NavLink>

            <NavLink
              to="/user/profile"
              className={({ isActive }) =>
                `flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/20"
                    : "text-slate-600 hover:bg-white hover:text-slate-950"
                }`
              }
            >
              <User size={19} />
              Profil
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
            >
              <LogOut size={19} />
              Déconnexion
            </button>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/70 bg-white/70 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-10">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() =>
                  setMobileMenuOpen((current) => !current)
                }
                className="rounded-xl border border-white/80 bg-white/90 p-2 text-slate-700 shadow-sm"
                aria-label="Ouvrir le menu"
              >
                {mobileMenuOpen ? (
                  <X size={22} />
                ) : (
                  <Menu size={22} />
                )}
              </button>

              <span className="font-bold text-slate-950">
                ESSTBooking
              </span>
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={goToNotifications}
                className="relative rounded-full border border-white/80 bg-white/90 p-3 text-slate-600 shadow-sm transition hover:-translate-y-0.5"
                aria-label="Notifications"
              >
                <Bell size={19} />

                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/user/profile")}
                className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-2.5 py-2 shadow-sm transition hover:-translate-y-0.5 sm:px-3"
              >
                <ProfileAvatar />

                <div className="hidden text-left sm:block">
                  <p className="max-w-40 truncate text-sm font-semibold text-slate-950">
                    {fullName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {roleLabel}
                  </p>
                </div>
              </button>
            </div>
          </header>

          {mobileMenuOpen && (
            <>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm lg:hidden"
                aria-label="Fermer le menu"
              />

              <aside className="fixed left-4 right-4 top-20 z-50 rounded-[26px] border border-white/80 bg-white/95 p-3 shadow-2xl backdrop-blur-xl lg:hidden">
                <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <ProfileAvatar size="h-11 w-11" />

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-950">
                      {fullName}
                    </p>

                    <p className="truncate text-xs text-slate-500">
                      {profile?.email}
                    </p>
                  </div>
                </div>

                <nav className="mt-3 space-y-1">
                  {[
                    ...navItems,
                    {
                      label: "Notifications",
                      path: "/user/notifications",
                      icon: Bell,
                    },
                    {
                      label: "Profil",
                      path: "/user/profile",
                      icon: User,
                    },
                  ].map(({ label, path, icon: Icon }) => (
                    <NavLink
                      key={path}
                      to={path}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                          isActive
                            ? "bg-gradient-to-r from-blue-600 to-indigo-500 text-white"
                            : "text-slate-600 hover:bg-blue-50"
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
                  className="mt-2 flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50"
                >
                  <LogOut size={19} />
                  Déconnexion
                </button>
              </aside>
            </>
          )}

          <main className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-10 lg:py-8">
            <Outlet context={{ profile, refreshProfile: setProfile }} />
          </main>

          <nav className="fixed bottom-4 left-4 right-4 z-50 grid grid-cols-4 rounded-[24px] border border-white/80 bg-white/90 p-2 shadow-[0_18px_50px_rgba(30,64,175,0.18)] backdrop-blur-xl lg:hidden">
            {[
              {
                label: "Accueil",
                path: "/user/home",
                icon: Home,
              },
              {
                label: "Salles",
                path: "/user/rooms",
                icon: DoorOpen,
              },
              {
                label: "Réservations",
                path: "/user/bookings",
                icon: CalendarDays,
              },
              {
                label: "Profil",
                path: "/user/profile",
                icon: User,
              },
            ].map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-2.5 text-[10px] font-semibold transition sm:text-[11px] ${
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/20"
                      : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                  }`
                }
              >
                <Icon size={20} />
                <span className="truncate">
                  {label}
                </span>
              </NavLink>
            ))}
          </nav>
        </section>
      </div>
    </div>
  );
}

export default UserLayout;