import {useState, useEffect} from 'react'

export default function App() {

  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");

  useEffect(() => {
    const fetchServerStatus = async() => {
      const response = await fetch("http://localhost:8000/api/status");
      const jsonRes = await response.json();
      setServerStatus(jsonRes.status);
    };

  fetchServerStatus();
  }, [])


  return(
    <div className = "text-center relative top-20 text-3xl">
      <p>Frontend</p>
      <p>{serverStatus}</p>
    </div>
  );
}
