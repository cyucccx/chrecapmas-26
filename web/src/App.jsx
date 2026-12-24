import { LogIn, LogOut } from 'lucide-react'
import { useAuth } from './hooks/useAuth'
import { useRecapData } from './hooks/useRecapData'
import RecapContainer from './components/RecapContainer'
import { getExternalBrowserUrl, isLineInAppBrowser } from './utils/browserContext'
import './App.css'

function App() {
  const {
    user,
    loading: authLoading,
    error: authError,
    isAuthorized,
    signIn,
    signOutUser,
  } = useAuth();
  const { data, loading, error, retry } = useRecapData({
    enabled: Boolean(user && isAuthorized),
    user,
  });

  if (authLoading) return <div className="app-state">Checking your session...</div>;

  if (!user) {
    const lineInApp = isLineInAppBrowser(navigator.userAgent);
    return (
      <main className="auth-screen">
        <section className="auth-panel">
          <p className="auth-kicker">chRECAPmas 2026</p>
          <h1 className="auth-title">Sign in to open your chRECAPmas</h1>
          {lineInApp ? <>
            <p className="auth-copy">請先用手機瀏覽器開啟，再使用 Google 登入，才能順利完成驗證。</p>
            <a className="auth-button" href={getExternalBrowserUrl(window.location.href)}>
              在瀏覽器開啟
            </a>
            <p className="auth-copy">如果沒有自動開啟，請點右上角選單，選擇「用其他應用程式開啟」或「在瀏覽器中開啟」。</p>
          </> : <>
            <p className="auth-copy">請使用 Google 驗證身份。</p>
            <button className="auth-button" type="button" onClick={signIn}>
              <LogIn size={20} aria-hidden="true" />
              Continue with Google
            </button>
          </>}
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
          <p className="auth-copy">
            {authError || '這個帳號沒有出現在任何 meetup 的可見名單中，因此無法查看 recap。'}
          </p>
          <button className="auth-button auth-button--secondary" type="button" onClick={signOutUser}>
            <LogOut size={20} aria-hidden="true" />
            Use another account
          </button>
        </section>
      </main>
    );
  }

  if (loading) return <div className="app-state"><div className="data-loading-state" role="status"><span className="slide-loading-spinner" aria-hidden="true" /><p>Your chRECAPmas is loading...</p></div></div>;
  if (error) {
    return (
      <div className="app-state app-state--error">
        <section className="data-loading-state"><p role="alert">{error}</p><button type="button" onClick={retry}>重新讀取</button><button type="button" onClick={signOutUser}>重新登入</button></section>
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
