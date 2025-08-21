require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// -----------------------------
// Home page
// -----------------------------
app.get('/', (req, res) => {
  res.render('index', { loggedIn: false });
});

// -----------------------------
// Discord OAuth2 login redirect
// -----------------------------
app.get('/login', (req, res) => {
  const CLIENT_ID = process.env.CLIENT_ID;
  const REDIRECT_URI = encodeURIComponent('http://localhost:3000/callback');
  const url = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&scope=identify%20guilds&response_type=code&redirect_uri=${REDIRECT_URI}`;
  res.redirect(url);
});

// -----------------------------
// OAuth2 callback
// -----------------------------
app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.send('No code provided');

  const params = new URLSearchParams();
  params.append('client_id', process.env.CLIENT_ID);
  params.append('client_secret', process.env.CLIENT_SECRET);
  params.append('grant_type', 'authorization_code');
  params.append('code', code);
  params.append('redirect_uri', 'http://localhost:3000/callback');

  try {
    // Use global fetch
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      body: params,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const tokenData = await tokenRes.json();
    if (tokenData.error) return res.send(`Error: ${tokenData.error_description}`);

    // Get user info
    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userData = await userRes.json();

    // Get guilds
    const guildRes = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const guildsData = await guildRes.json();

    res.render('dashboard', { user: userData, servers: guildsData });
  } catch (err) {
    console.error(err);
    res.send('An error occurred');
  }
});

// -----------------------------
// Start server
// -----------------------------
app.listen(PORT, () => console.log(`Dashboard running at http://localhost:${PORT}`));
