import { useState, useEffect } from 'react';
// import { collection, getDocs } from 'firebase/firestore';
// import { db } from '../firebase';

export function useRecapData(collectionName = 'events') {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Mock data only for now as requested
        const mockItems = [
          { id: '1', title: 'Start of 2026', type: 'intro', description: 'What a year it has been!' },
          { id: '2', title: 'Top Event', type: 'stat', count: 42, label: 'Friends Met' },
          { id: '3', title: 'Favorite Spot', type: 'stat', label: 'Coffee Shop' },
          { id: '4', title: 'Late Night Talks', type: 'stat', count: 15, label: 'Past Midnight' },
          { id: '5', title: 'See you next year!', type: 'summary' }
        ];
        
        // Simulate network delay
        setTimeout(() => {
             setData(mockItems);
             setLoading(false);
        }, 1000);
        
      } catch (err) {
        console.error("Error fetching documents: ", err);
        setError("Failed to load data.");
        setLoading(false);
      }
    };

    fetchData();
  }, [collectionName]);

  return { data, loading, error };
}
