import { AnimatePresence, motion } from "motion/react";

function BottomSheet({
  open,
  onClose,
  children,
  maxWidth = "max-w-xl",
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm sm:items-center sm:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.section
            initial={{ y: "100%", opacity: 0.95 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.95 }}
            transition={{
              type: "spring",
              stiffness: 320,
              damping: 30,
            }}
            className={`max-h-[92vh] w-full overflow-y-auto rounded-t-[30px] bg-white p-5 shadow-2xl sm:${maxWidth} sm:rounded-[30px] sm:p-7`}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />

            {children}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default BottomSheet;