import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../firebase';
import { getUserRole, ROLES, getRoleAllowedTabs } from '../../utils/teamStorage';

const ProtectedRoute = () => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      if (currentUser) {
        setUser(currentUser);
        try {
          const userRole = await getUserRole(currentUser.email);
          if (active) setRole(userRole || 'admin');
        } catch (_) {
          if (active) setRole('admin');
        }
      } else {
        setUser(null);
        setRole(null);
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-bloom-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-bloom-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/admin/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  // Role-based route enforcement
  if (role && role !== 'admin') {
    const roleConfig = Object.values(ROLES).find(r => r.id === role);
    const allowedTabs = getRoleAllowedTabs(role);
    const pathname = location.pathname.toLowerCase();

    // Mapping of paths to tabs
    let currentTab = null;
    if (pathname.includes('/admin/pages')) currentTab = 'pages';
    else if (pathname.includes('/admin/blogs')) currentTab = 'blogs';
    else if (pathname.includes('/admin/jobs')) currentTab = 'jobs';
    else if (pathname.includes('/admin/case-studies')) currentTab = 'case-studies';

    // If user is at /admin/dashboard or attempting an unauthorized path, redirect to their default path
    if (pathname === '/admin/dashboard' || (currentTab && !allowedTabs.includes(currentTab))) {
      const target = roleConfig?.defaultPath || '/admin/blogs';
      if (pathname !== target) {
        return <Navigate to={target} replace />;
      }
    }
  }

  return <Outlet context={{ user, role }} />;
};

export default ProtectedRoute;
