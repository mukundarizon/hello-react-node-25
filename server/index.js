import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.post('/hello', (req, res) => {
  const { user } = req.body;
  if (!user) {
    return res.status(400).json({ error: 'User name is required' });
  }
  res.json({ message: `hello ${user}` });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
