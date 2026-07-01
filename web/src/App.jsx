import { LogIn } from 'lucide-react'
import { useAuth } from './hooks/useAuth'
import { useRecapData } from './hooks/useRecapData'
import RecapContainer from './components/RecapContainer'
import './App.css'

function App() {
  const {
    user,
    loading: authLoading,
    error: authError,
    isAuthorized,
    signIn,
  } = useAuth();
  const { data, loading, error } = useRecapData('meetups', {
    enabled: Boolean(user && isAuthorized),
    user,
  });

  if (authLoading) return <div className="app-state">Checking your session...</div>;

  if (!user) {
    return (
      <main className="auth-screen">
        <section className="auth-panel">
          <p className="auth-kicker">CH Recap</p>
          <h1 className="auth-title">Sign in to view your recap</h1>
          <p className="auth-copy">使用 Google OAuth 驗證身份後，才會載入 Firebase meetup dataset。</p>
          <button className="auth-button" type="button" onClick={signIn}>
            <LogIn size={20} aria-hidden="true" />
            Continue with Google
          </button>
          {authError && <p className="auth-error">{authError}</p>}
        </section>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="auth-screen">
        <section className="auth-panel">
          <p className="auth-kicker">Signed in as</p>
          <h1 className="auth-title">{user.email}</h1>
          <p className="auth-copy">這個帳號目前沒有被允許查看 recap。請把 email 加進 `VITE_ALLOWED_EMAILS`。</p>
        </section>
      </main>
    );
  }

  if (loading) return <div className="app-state">Loading your recap...</div>;
  if (error) {
    return (
      <div className="app-state app-state--error">
        <p>{error}</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="app-state">
        <p>No recap data is available for {user.email} yet.</p>
      </div>
    );
  }

  return (
    <RecapContainer slides={data} />
  )
}

export default App
