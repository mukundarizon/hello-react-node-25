

import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login.jsx';
import VoiceInput from './VoiceInput.jsx';


function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/voice" element={<VoiceInput />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App
