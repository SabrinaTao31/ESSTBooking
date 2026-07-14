import {
    ArrowRight,
    Check,
    DoorOpen,
    Users,
  } from "lucide-react";
  import { motion } from "motion/react";
  
  function RoomCard({
    name,
    capacity,
    status,
    equipments = [],
    onReserve,
  }) {
    const isAvailable = status === "Disponible";
  
    return (
      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -6 }}
        transition={{ duration: 0.22 }}
        className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_rgba(15,23,42,0.06)] transition-shadow duration-300 hover:shadow-[0_20px_55px_rgba(0,87,184,0.14)]"
      >
        <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-[#EAF3FF]">
          <div className="h-full w-1/2 bg-gradient-to-r from-[#0057B8] to-[#2D7DFF] transition-all duration-500 group-hover:w-full" />
        </div>
  
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#0057B8] shadow-sm">
              <DoorOpen size={21} />
            </div>
  
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Salle ESST
              </p>
  
              <h2 className="mt-1 truncate text-lg font-bold text-slate-950">
                {name}
              </h2>
            </div>
          </div>
  
          <span
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
              isAvailable
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isAvailable ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
  
            {status}
          </span>
        </div>
  
        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-600">
          <Users size={17} className="text-slate-400" />
          {capacity} places
        </div>
  
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Équipements fixes
          </p>
  
          <div className="mt-3 space-y-2">
            {equipments.slice(0, 3).map((equipment) => (
              <div
                key={equipment}
                className="flex items-center gap-2 text-sm text-slate-600"
              >
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF3FF]">
                  <Check size={12} className="text-[#0057B8]" />
                </div>
  
                <span>{equipment}</span>
              </div>
            ))}
  
            {equipments.length > 3 && (
              <p className="pl-7 text-xs font-semibold text-[#0057B8]">
                + {equipments.length - 3} autres équipements
              </p>
            )}
          </div>
        </div>
  
        <button
          type="button"
          onClick={onReserve}
          disabled={!isAvailable}
          className={`mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 font-semibold transition-all duration-200 ${
            isAvailable
              ? "bg-[#0057B8] text-white shadow-lg shadow-blue-900/10 hover:-translate-y-0.5 hover:bg-[#00489A]"
              : "cursor-not-allowed bg-slate-100 text-slate-400"
          }`}
        >
          {isAvailable ? "Réserver" : "Indisponible"}
  
          {isAvailable && (
            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          )}
        </button>
      </motion.article>
    );
  }
  
  export default RoomCard;