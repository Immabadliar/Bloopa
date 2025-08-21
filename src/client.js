require('dotenv').config();
const { Client, GatewayIntentBits, Partials, EmbedBuilder, PermissionsBitField } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel],
});

const PREFIX = '!';
const xpMap = new Map();
const warningsMap = new Map();

client.on('ready', () => console.log(`Logged in as ${client.user.tag}`));

client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // ======================
  // MODERATION
  // ======================
  if (command === 'kick') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers))
      return message.reply('You do not have permission to kick.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Mention someone to kick.');
    await member.kick().catch(err => message.reply('Cannot kick that member.'));
    return message.channel.send(`Kicked ${member.user.tag}`);
  }

  if (command === 'ban') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
      return message.reply('You do not have permission to ban.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Mention someone to ban.');
    await member.ban().catch(err => message.reply('Cannot ban that member.'));
    return message.channel.send(`Banned ${member.user.tag}`);
  }

  if (command === 'mute') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
      return message.reply('You do not have permission to mute.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Mention someone to mute.');
    const muteRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'muted');
    if (!muteRole) return message.reply('No mute role found.');
    await member.roles.add(muteRole).catch(err => message.reply('Failed to mute.'));
    return message.channel.send(`Muted ${member.user.tag}`);
  }

  if (command === 'warn') {
    const member = message.mentions.members.first();
    if (!member) return message.reply('Mention someone to warn.');
    const reason = args.join(' ') || 'No reason provided';
    const warns = warningsMap.get(member.id) || [];
    warns.push({ moderator: message.author.tag, reason, date: new Date() });
    warningsMap.set(member.id, warns);
    return message.channel.send(`Warned ${member.user.tag} (${warns.length} total warnings)`);
  }

  if (command === 'clear') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
      return message.reply('You do not have permission to clear messages.');
    const amount = parseInt(args[0]) || 5;
    await message.channel.bulkDelete(amount).catch(err => message.reply('Cannot delete messages.'));
    return message.channel.send(`Deleted ${amount} messages`).then(msg => setTimeout(() => msg.delete(), 3000));
  }

  // ======================
  // FUN / SOCIAL
  // ======================
  if (command === 'ping') return message.reply(`Pong! ${client.ws.ping}ms`);
  if (command === 'say') {
    const text = args.join(' ');
    if (!text) return message.reply('Say what?');
    return message.channel.send(text);
  }
  if (command === 'avatar') {
    const user = message.mentions.users.first() || message.author;
    return message.channel.send(user.displayAvatarURL({ dynamic: true, size: 1024 }));
  }
  if (command === 'hug') {
    const user = message.mentions.users.first();
    if (!user) return message.reply('Mention someone to hug.');
    return message.channel.send(`${message.author} hugs ${user}! 🤗`);
  }

  // ======================
  // XP / LEVELS
  // ======================
  let xp = xpMap.get(message.author.id) || 0;
  xp += Math.floor(Math.random() * 10) + 5;
  xpMap.set(message.author.id, xp);
  if (xp % 100 === 0) message.channel.send(`${message.author} leveled up! Current XP: ${xp}`);

  // ======================
  // POLLS / GIVEAWAYS
  // ======================
  if (command === 'poll') {
    const question = args.join(' ');
    if (!question) return message.reply('Provide a question.');
    const poll = await message.channel.send(`📊 **Poll:** ${question}`);
    await poll.react('👍');
    await poll.react('👎');
  }

  if (command === 'giveaway') {
    const time = parseInt(args[0]);
    const prize = args.slice(1).join(' ');
    if (!time || !prize) return message.reply('Usage: !giveaway <seconds> <prize>');
    const gMsg = await message.channel.send(`🎉 Giveaway: ${prize}\nReact with 🎉 to enter! Ends in ${time}s`);
    await gMsg.react('🎉');

    setTimeout(() => {
      const users = gMsg.reactions.cache.get('🎉').users.cache.filter(u => !u.bot);
      const winner = users.random();
      message.channel.send(`🎉 Congratulations ${winner}! You won **${prize}**!`);
    }, time * 1000);
  }
});

client.login(process.env.TOKEN);
