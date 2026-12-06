import { useCallback, useEffect, useState } from 'react';
import {
  FileSearch,
  Plus,
  History,
  LogOut,
  Menu,
  X,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UploadForm from '../components/UploadForm';
import AnalysisResult from '../components/AnalysisResult';
import ThemeToggle from '../components/ThemeToggle';
import {
  formatDate,
  getJdSnippet,
  getScoreTheme,
  normalizeAnalysis,
} from '../utils/formatters';

const Dashboard = () => {
  const { user, logout } = useAuth();

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const response = await api.get('/analysis/history');
      setHistory(response.data.data || []);
    } catch (error) {
      if (error.response?.status !== 401) {
        toast.error('Could not load analysis history.');
      }
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSelectHistoryItem = async (id) => {
    setLoadingReport(true);
    setMobileMenuOpen(false);
    try {
      const response = await api.get(`/analysis/${id}`);
      const normalized = normalizeAnalysis(response.data.data);
      setSelectedAnalysis(normalized);
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Failed to load analysis report.'
      );
    } finally {
      setLoadingReport(false);
    }
  };

  const handleAnalysisComplete = (newAnalysis) => {
    setSelectedAnalysis(newAnalysis);
    fetchHistory();
  };

  const handleNewAnalysis = () => {
    setSelectedAnalysis(null);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully.');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 transition-colors duration-200">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
        {(!sidebarCollapsed || isMobile) && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
              <FileSearch className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate tracking-tight">
              Resume Analyser
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5 mx-auto md:mx-0">
          {(!sidebarCollapsed || isMobile) && (
            <ThemeToggle className="p-1.5 border-transparent dark:border-transparent bg-transparent dark:bg-transparent" />
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
              className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* New Analysis Button */}
      <div className="p-3 shrink-0 space-y-2">
        <button
          type="button"
          onClick={handleNewAnalysis}
          className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white text-white text-sm font-medium transition-colors cursor-pointer ${
            sidebarCollapsed && !isMobile ? 'px-0' : ''
          }`}
          title="New Analysis"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>New Analysis</span>}
        </button>

        {sidebarCollapsed && !isMobile && (
          <div className="flex justify-center">
            <ThemeToggle className="w-full flex items-center justify-center" />
          </div>
        )}
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {(!sidebarCollapsed || isMobile) && (
          <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            <History className="w-3.5 h-3.5" />
            <span>Past Analyses</span>
          </div>
        )}

        {loadingHistory ? (
          <div className="flex items-center justify-center py-8 text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-teal-700 dark:text-teal-400" />
          </div>
        ) : history.length === 0 ? (
          (!sidebarCollapsed || isMobile) && (
            <div className="px-3 py-6 text-center rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                No past analyses yet
              </p>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
                Upload a resume to create your first report.
              </p>
            </div>
          )
        ) : (
          history.map((item) => {
            const isActive = selectedAnalysis?.id === item._id;
            const atsScore = Math.round(item.scores?.atsScore ?? 0);
            const scoreTheme = getScoreTheme(atsScore);

            if (sidebarCollapsed && !isMobile) {
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleSelectHistoryItem(item._id)}
                  title={`${getJdSnippet(item.jobDescription, 40)} (${atsScore}%)`}
                  className={`w-full flex items-center justify-center py-2.5 rounded-md font-mono tabular-nums text-xs font-semibold border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-50 border-teal-200 text-teal-800 dark:bg-teal-500/10 dark:border-teal-500/30 dark:text-teal-400'
                      : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {atsScore}%
                </button>
              );
            }

            return (
              <button
                key={item._id}
                type="button"
                onClick={() => handleSelectHistoryItem(item._id)}
                className={`w-full text-left p-3 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-l-2 border-teal-700 dark:border-teal-400 bg-zinc-50 dark:bg-zinc-800/70 rounded-r-md'
                    : 'border-l-2 border-transparent rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 line-clamp-2 leading-snug">
                    {getJdSnippet(item.jobDescription, 56)}
                  </p>
                  <span
                    className={`px-2 py-0.5 font-mono tabular-nums text-[11px] font-semibold rounded-md border shrink-0 ${scoreTheme.badgeClass}`}
                  >
                    {atsScore}%
                  </span>
                </div>
                <p className="font-mono tabular-nums text-[11px] text-zinc-400 dark:text-zinc-500 mt-1.5">
                  {formatDate(item.analyzedAt)}
                </p>
              </button>
            );
          })
        )}
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-zinc-100 dark:border-zinc-800 shrink-0">
        {sidebarCollapsed && !isMobile ? (
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="w-full flex items-center justify-center p-2.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                  {user?.name || 'User'}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {user?.email || ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md text-zinc-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F8F7] dark:bg-zinc-950 transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="p-1.5 -ml-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              Resume Analyser
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleNewAnalysis}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {loadingReport ? (
            <div className="flex flex-col items-center justify-center py-24 text-zinc-500 dark:text-zinc-400">
              <Loader2 className="w-8 h-8 animate-spin text-teal-700 dark:text-teal-400 mb-3" />
              <p className="text-sm font-medium">
                Loading analysis report...
              </p>
            </div>
          ) : selectedAnalysis ? (
            <AnalysisResult
              analysis={selectedAnalysis}
              onNewAnalysis={handleNewAnalysis}
            />
          ) : (
            <UploadForm onAnalysisComplete={handleAnalysisComplete} />
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
