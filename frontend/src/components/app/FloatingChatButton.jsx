import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';

export default function FloatingChatButton() {
  const navigate = useNavigate();
  const location = useLocation();

  const isChatPage = location.pathname.startsWith('/app/chatbot');

  return (
    <AnimatePresence>
      {!isChatPage && (
        <motion.button
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={{ duration: 0.2 }}
          onClick={() => navigate('/app/chatbot')}
          className="fixed bottom-6 right-6 z-50 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700"
        >
          Ask SyncNotes AI
        </motion.button>
      )}
    </AnimatePresence>
  );
}
