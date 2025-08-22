import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'react';

export default function VoiceInput() {
  const location = useLocation();
  const navigate = useNavigate();
  const [recording, setRecording] = useState(false);
  const [freqData, setFreqData] = useState([]);
  const [audioContext, setAudioContext] = useState(null);
  const [analyser, setAnalyser] = useState(null);
  const [source, setSource] = useState(null);
  const [rafId, setRafId] = useState(null);
  const canvasRef = useRef();

  const username = location.state?.username || 'User';

  const draw = (analyser, dataArray, canvas, ctx) => {
    analyser.getFloatFrequencyData(dataArray);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    for (let i = 0; i < dataArray.length; i++) {
      const x = (i / dataArray.length) * canvas.width;
      const y = canvas.height - ((dataArray[i] + 140) / 140) * canvas.height;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#0074D9';
    ctx.stroke();
    // Draw A440 reference
    const a440Index = Math.round(440 / (audioContext.sampleRate / 2) * dataArray.length);
    const a440X = (a440Index / dataArray.length) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(a440X, 0);
    ctx.lineTo(a440X, canvas.height);
    ctx.strokeStyle = 'red';
    ctx.stroke();
  };

  const startRecording = async () => {
    if (recording) return;
    setRecording(true);
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(stream);
    const analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 2048;
    src.connect(analyserNode);
    setAudioContext(ctx);
    setAnalyser(analyserNode);
    setSource(src);
    const dataArray = new Float32Array(analyserNode.frequencyBinCount);
    const canvas = canvasRef.current;
    const ctx2d = canvas.getContext('2d');
    const render = () => {
      draw(analyserNode, dataArray, canvas, ctx2d);
      setRafId(requestAnimationFrame(render));
    };
    render();
  };

  const stopRecording = () => {
    setRecording(false);
    if (rafId) cancelAnimationFrame(rafId);
    if (audioContext) audioContext.close();
    setAudioContext(null);
    setAnalyser(null);
    setSource(null);
  };

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', textAlign: 'center' }}>
      <h2>Hello, {username}!</h2>
      <button onClick={recording ? stopRecording : startRecording} style={{ padding: 12, marginBottom: 20 }}>
        {recording ? 'Stop' : 'Record'}
      </button>
      <div>
        <canvas ref={canvasRef} width={500} height={200} style={{ border: '1px solid #ccc' }} />
        <div style={{ color: 'red', marginTop: 8 }}>Red line = A440 Hz reference</div>
      </div>
      <button onClick={() => navigate('/')} style={{ marginTop: 24 }}>Logout</button>
    </div>
  );
}
