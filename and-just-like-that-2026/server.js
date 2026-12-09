const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to Render PostgreSQL via DATABASE_URL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
    ? { rejectUnauthorized: false }
    : false
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Auto-create database tables on startup
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS choice_events (
      id SERIAL PRIMARY KEY,
      scene_id TEXT NOT NULL,
      choice_label TEXT NOT NULL,
      archetype TEXT NOT NULL,
      branch TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS completed_runs (
      id SERIAL PRIMARY KEY,
      winner TEXT NOT NULL,
      branch TEXT,
      rachel_score INT NOT NULL,
      jamey_score INT NOT NULL,
      carmen_score INT NOT NULL,
      alex_score INT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
}

// 1. Record an individual decision node pick
app.post('/api/choice', async (req, res) => {
  const { sceneId, choiceLabel, archetype, branch } = req.body;
  if (!sceneId || !choiceLabel || !archetype) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    await pool.query(
      'INSERT INTO choice_events (scene_id, choice_label, archetype, branch) VALUES ($1, $2, $3, $4)',
      [sceneId, choiceLabel, archetype, branch || null]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to log choice' });
  }
});

// 2. Record a finished playthrough & archetype scores
app.post('/api/complete', async (req, res) => {
  const { winner, branch, scores } = req.body;
  if (!winner || !scores) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    await pool.query(
      `INSERT INTO completed_runs (winner, branch, rachel_score, jamey_score, carmen_score, alex_score)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        winner,
        branch || null,
        scores.rachel || 0,
        scores.jamey || 0,
        scores.carmen || 0,
        scores.alex || 0
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to log run' });
  }
});

// 3. Get aggregated live stats for what people pick
app.get('/api/stats', async (req, res) => {
  try {
    const choiceRows = await pool.query(`
      SELECT scene_id, choice_label, archetype, COUNT(*)::int AS count
      FROM choice_events
      GROUP BY scene_id, choice_label, archetype
      ORDER BY scene_id, count DESC
    `);

    const winnerRows = await pool.query(`
      SELECT winner, COUNT(*)::int AS count
      FROM completed_runs
      GROUP BY winner
      ORDER BY count DESC
    `);

    res.json({
      choices: choiceRows.rows,
      winners: winnerRows.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// 4. Download raw choice dataset as CSV
app.get('/api/export.csv', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, scene_id, choice_label, archetype, branch, created_at FROM choice_events ORDER BY created_at DESC'
    );
    const header = 'id,scene_id,choice_label,archetype,branch,created_at\n';
    const csv = rows.map(r =>
      `${r.id},"${r.scene_id}","${r.choice_label.replace(/"/g, '""')}","${r.archetype}","${r.branch || ''}","${r.created_at.toISOString()}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="nyc_city_girl_dataset.csv"');
    res.send(header + csv);
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to export CSV');
  }
});

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Database init failed:', err);
    process.exit(1);
  });