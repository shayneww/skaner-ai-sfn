import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Scanner from './pages/Scanner';
import Leaderboard from './pages/Leaderboard';

export default function App() {
  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element = {<Scanner/>}></Route>
        <Route path="/leaderboard" element = {<Leaderboard/>}></Route>
      </Routes>
    </BrowserRouter>
  );
}