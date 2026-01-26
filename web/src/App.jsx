import { useRecapData } from './hooks/useRecapData'
import RecapContainer from './components/RecapContainer'
import './App.css'

function App() {
  const { data, loading, error } = useRecapData('events');

  if (loading) return <div className="h-screen w-screen flex items-center justify-center bg-black text-white">Loading your recap...</div>;
  if (error) return <div className="h-screen w-screen flex items-center justify-center bg-black text-red-500">{error}</div>;

  return (
    <RecapContainer slides={data} />
  )
}

export default App
