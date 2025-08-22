
import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'react';


export default function VoiceInput() {
  const location = useLocation();
  const navigate = useNavigate();
  const [recording, setRecording] = useState(false);
  const [audioContext, setAudioContext] = useState(null);
  const [analyser, setAnalyser] = useState(null);
  const [source, setSource] = useState(null);
  const [rafId, setRafId] = useState(null);
  const [lastDataArray, setLastDataArray] = useState(null);
  const [deviceLabel, setDeviceLabel] = useState('');
  const canvasRef = useRef();

  const username = location.state?.username || 'User';

  // Helper: get note names and frequencies for horizontal lines
  const getNoteLines = (audioCtx, canvasHeight) => {
    if (!audioCtx) return [];
    // Notes from C4 (261.63 Hz) to C6 (1046.50 Hz)
    const notes = [
      { name: 'C4', freq: 261.63 }, { name: 'D4', freq: 293.66 }, { name: 'E4', freq: 329.63 }, { name: 'F4', freq: 349.23 },
      { name: 'G4', freq: 392.00 }, { name: 'A4', freq: 440.00 }, { name: 'B4', freq: 493.88 },
      { name: 'C5', freq: 523.25 }, { name: 'D5', freq: 587.33 }, { name: 'E5', freq: 659.25 }, { name: 'F5', freq: 698.46 },
      { name: 'G5', freq: 783.99 }, { name: 'A5', freq: 880.00 }, { name: 'B5', freq: 987.77 },
      { name: 'C6', freq: 1046.50 }
    ];
    // Map note frequency to bin index and y position
    return notes.map(note => {
      const bin = Math.round(note.freq / (audioCtx.sampleRate / 2) * 1024); // 1024 = fftSize/2
      // y = canvas.height - (bin/1024) * canvas.height
      return { ...note, y: canvasHeight - (bin / 1024) * canvasHeight };
    });
  };

  const draw = (analyser, dataArray, canvas, ctx, audioCtx) => {
    analyser.getFloatFrequencyData(dataArray);
    setLastDataArray(new Float32Array(dataArray));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw horizontal note lines
    if (audioCtx) {
      const noteLines = getNoteLines(audioCtx, canvas.height);
      // Reserve 80px for note labels
      noteLines.forEach(({ name, y, freq }) => {
        ctx.beginPath();
        ctx.moveTo(80, y);
        ctx.lineTo(canvas.width, y);
        ctx.strokeStyle = name[0] === 'A' ? 'red' : '#aaa';
        ctx.setLineDash(name[0] === 'A' ? [4, 2] : [2, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = name[0] === 'A' ? 'red' : '#333';
        ctx.textAlign = 'right';
        ctx.fillText(`${name} (${Math.round(freq)} Hz)`, 75, y + 4);
      });
    }
    // Draw frequency graph
    ctx.beginPath();
    for (let i = 0; i < dataArray.length; i++) {
      // Shift graph right by 80px
      const x = 80 + (i / dataArray.length) * (canvas.width - 80);
      const y = canvas.height - ((dataArray[i] + 140) / 140) * canvas.height;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#0074D9';
    ctx.stroke();
  };

  const drawLastData = () => {
    if (!lastDataArray) return;
    const canvas = canvasRef.current;
    const ctx2d = canvas.getContext('2d');
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    // Draw horizontal note lines
    if (audioContext) {
      const noteLines = getNoteLines(audioContext, canvas.height);
      noteLines.forEach(({ name, y, freq }) => {
        ctx2d.beginPath();
        ctx2d.moveTo(80, y);
        ctx2d.lineTo(canvas.width, y);
        ctx2d.strokeStyle = name[0] === 'A' ? 'red' : '#aaa';
        ctx2d.setLineDash(name[0] === 'A' ? [4, 2] : [2, 2]);
        ctx2d.stroke();
        ctx2d.setLineDash([]);
        ctx2d.font = 'bold 13px sans-serif';
        ctx2d.fillStyle = name[0] === 'A' ? 'red' : '#333';
        ctx2d.textAlign = 'right';
        ctx2d.fillText(`${name} (${Math.round(freq)} Hz)`, 75, y + 4);
      });
    }
    // Draw frequency graph
    ctx2d.beginPath();
    for (let i = 0; i < lastDataArray.length; i++) {
      // Shift graph right by 80px
      const x = 80 + (i / lastDataArray.length) * (canvas.width - 80);
      const y = canvas.height - ((lastDataArray[i] + 140) / 140) * canvas.height;
      ctx2d.lineTo(x, y);
    }
    ctx2d.strokeStyle = '#0074D9';
    ctx2d.stroke();
  };

  const startRecording = async () => {
    if (recording) return;
    setRecording(true);
    setDeviceLabel('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Get device label
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInput = devices.find(d => d.kind === 'audioinput' && stream.getAudioTracks()[0]?.label === d.label);
      setDeviceLabel(audioInput ? audioInput.label : stream.getAudioTracks()[0]?.label || 'Unknown');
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
        draw(analyserNode, dataArray, canvas, ctx2d, ctx);
        setRafId(requestAnimationFrame(render));
      };
      render();
    } catch (err) {
      setDeviceLabel('Error accessing microphone');
      setRecording(false);
    }
  };

  const stopRecording = () => {
    setRecording(false);
    if (rafId) cancelAnimationFrame(rafId);
    if (audioContext) audioContext.close();
    setAudioContext(null);
    setAnalyser(null);
    setSource(null);
    // Draw the last captured data
    setTimeout(drawLastData, 100);
  };

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', textAlign: 'center' }}>
      <h2>Hello, {username}!</h2>
      <div style={{ marginBottom: 10, color: '#555' }}>
        Recording device: {deviceLabel || 'Not started'}
      </div>
      <button onClick={recording ? stopRecording : startRecording} style={{ padding: 12, marginBottom: 20 }}>
        {recording ? 'Stop' : 'Record'}
      </button>
      <div>
  <canvas ref={canvasRef} width={600} height={200} style={{ border: '1px solid #ccc', background: '#fff' }} />
        <div style={{ color: 'red', marginTop: 8 }}>Red line = A440 Hz reference</div>
      </div>
      <button onClick={() => navigate('/')} style={{ marginTop: 24 }}>Logout</button>
    </div>
  );
}
