import { Outlet } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar.jsx';
import Topbar from '../../components/layout/Topbar.jsx';
import FloatingChatButton from '../../components/app/FloatingChatButton.jsx';

export default function AppLayout() {
  return (
    <div className="h-full bg-[rgb(var(--bg))]">
      <div className="mx-auto flex h-full max-w-[1400px]">
        <div className="hidden md:block">
          <Sidebar />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="min-h-0 flex-1 overflow-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>

      <FloatingChatButton />
    </div>
  );
}
