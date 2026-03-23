require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/recommend', async (req, res) => {
  const { age, actors, directors, genres, langs, era, mood, extras } = req.body;
  const moodLabel = mood < 33 ? 'light fun' : mood > 66 ? 'dark intense' : 'balanced';

  const prompt = `Return ONLY a valid JSON array, no markdown, no explanation.
User: age=${age||'?'}, actors=${(actors||[]).join(',')||'any'}, directors=${(directors||[]).join(',')||'any'}, genres=${(genres||[]).join(',')||'any'}, languages=${(langs||[]).join(',')||'any'}, era=${era||'any'}, mood=${moodLabel}, notes=${extras||'none'}
Return 6 movies:
[{"rank":1,"title":"","year":0,"language":"","genres":[],"director":"","cast":[],"rating":"","reason":"why this fits user","hook":"standout quality"}]`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2000
      })
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'Groq error' });

    const text = data.choices?.[0]?.message?.content || '';
    const match = text.replace(/```json|```/gi, '').match(/\[[\s\S]*\]/);
    if (!match) return res.status(500).json({ error: 'Could not parse response. Try again.' });

    res.json({ movies: JSON.parse(match[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('*', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(3000, () => console.log('\n✦ CineMatch running at http://localhost:3000\n'));