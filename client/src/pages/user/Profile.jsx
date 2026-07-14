import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  LogOut,
  Mail,
  Save,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

function Profile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");

  const [stats, setStats] = useState({
    total: 0,
    confirmed: 0,
    rejected: 0,
    pending: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadProfile() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setError("Votre session a expiré.");
      setLoading(false);
      return;
    }

    const [profileResult, bookingsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email, role, avatar_url")
        .eq("id", user.id)
        .single(),

      supabase
        .from("bookings")
        .select("status")
        .eq("user_id", user.id),
    ]);

    if (profileResult.error || bookingsResult.error) {
      console.error({
        profile: profileResult.error,
        bookings: bookingsResult.error,
      });

      setError("Impossible de charger votre profil.");
      setLoading(false);
      return;
    }

    const loadedProfile = profileResult.data;
    const bookings = bookingsResult.data ?? [];

    setProfile(loadedProfile);
    setFullName(loadedProfile.full_name ?? "");
    setAvatarUrl(loadedProfile.avatar_url ?? "");

    setStats({
      total: bookings.length,

      confirmed: bookings.filter(
        (booking) => booking.status === "confirmed"
      ).length,

      rejected: bookings.filter(
        (booking) => booking.status === "rejected"
      ).length,

      pending: bookings.filter(
        (booking) => booking.status === "pending"
      ).length,
    });

    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  async function saveProfile(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!fullName.trim()) {
      setError("Le nom ne peut pas être vide.");
      return;
    }

    if (!profile?.id) {
      setError("Profil introuvable.");
      return;
    }

    setSaving(true);

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id);

    setSaving(false);

    if (updateError) {
      console.error(updateError);
      setError("Impossible de modifier votre profil.");
      return;
    }

    setProfile((currentProfile) => ({
      ...currentProfile,
      full_name: fullName.trim(),
    }));

    setMessage("Profil mis à jour.");
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Utilisez une image JPG, PNG ou WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError("L’image ne doit pas dépasser 3 Mo.");
      event.target.value = "";
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setError("Votre session a expiré. Reconnectez-vous puis réessayez.");
      event.target.value = "";
      return;
    }

    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }

    const localPreviewUrl = URL.createObjectURL(file);
    setAvatarPreview(localPreviewUrl);
    setUploading(true);

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/avatar.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type,
          cacheControl: "0",
        });

      if (uploadError) {
        throw new Error(`Erreur Storage : ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData?.publicUrl;

      if (!publicUrl) {
        throw new Error("Impossible de récupérer l’adresse de la photo.");
      }

      const avatarWithCacheBust = `${publicUrl}?v=${Date.now()}`;

      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: avatarWithCacheBust,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select("id, full_name, email, role, avatar_url")
        .single();

      if (profileError) {
        throw new Error(`Erreur profil : ${profileError.message}`);
      }

      if (!updatedProfile?.avatar_url) {
        throw new Error(
          "La photo a été envoyée, mais son adresse n’a pas été enregistrée dans le profil."
        );
      }

      setProfile(updatedProfile);
      setFullName(updatedProfile.full_name ?? "");
      setAvatarUrl(updatedProfile.avatar_url);
      setAvatarPreview("");

      URL.revokeObjectURL(localPreviewUrl);

      setMessage("Photo de profil mise à jour.");
    } catch (uploadError) {
      console.error("Erreur lors de l’envoi de la photo :", uploadError);

      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "La photo n’a pas pu être enregistrée."
      );

      setAvatarPreview("");
      URL.revokeObjectURL(localPreviewUrl);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    navigate("/");
  }

  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  if (loading) {
    return (
      <p className="text-sm text-slate-500">
        Chargement du profil…
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header>
        <p className="text-sm font-semibold text-[#0057B8]">
          Espace utilisateur
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">
          Mon profil
        </h1>
      </header>

      {error && (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <Check size={16} />
          {message}
        </p>
      )}

      <section className="mt-5 rounded-[26px] border border-white/80 bg-white/80 p-5 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            {avatarPreview || avatarUrl ? (
              <img
                src={avatarPreview || avatarUrl}
                alt="Photo de profil"
                className="h-24 w-24 rounded-full object-cover ring-4 ring-[#EAF3FF]"
                onError={(event) => {
                  console.error(
                    "Impossible d’afficher la photo :",
                    event.currentTarget.src
                  );
                  setAvatarUrl("");
                }}
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0057B8] text-2xl font-bold text-white ring-4 ring-[#EAF3FF]">
                {initials}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-0 right-0 rounded-full bg-white p-2.5 text-[#0057B8] shadow-lg ring-1 ring-slate-200 transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Modifier la photo"
            >
              <Camera size={17} />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={uploadAvatar}
              className="hidden"
            />
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-950">
            {profile?.full_name}
          </h2>

          <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            <Mail size={15} />
            {profile?.email}
          </p>

          {uploading && (
            <p className="mt-2 text-xs font-semibold text-[#0057B8]">
              Envoi de la photo…
            </p>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Total", stats.total],
            ["Confirmées", stats.confirmed],
            ["En attente", stats.pending],
            ["Refusées", stats.rejected],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl bg-slate-50 p-3 text-center"
            >
              <p className="text-xl font-bold text-slate-950">
                {value}
              </p>

              <p className="text-[11px] font-semibold text-slate-500">
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <form
        onSubmit={saveProfile}
        className="mt-4 rounded-[26px] border border-white/80 bg-white/80 p-5 shadow-sm"
      >
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <User size={17} />
          Nom complet
        </label>

        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0057B8]"
        />

        <button
          type="submit"
          disabled={saving}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0057B8] px-4 py-3 font-semibold text-white transition hover:bg-[#004a9d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save size={18} />

          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>

      <button
        type="button"
        onClick={logout}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        <LogOut size={18} />
        Déconnexion
      </button>
    </div>
  );
}

export default Profile;