const { getPrefix } = global.utils;
const { commands, aliases } = global.GoatBot;

const HELP_VIDEO_URL = "https://files.catbox.moe/uoljwh.mp4";

// ===== Style settings =====
const CREATOR = "𝐀𝐊𝐀𝐒𝐇";
const LINE = "🌸─────────────────🌸";
const BORDER = "🐼🎀━━━━━━━━━━━━━━🎀🐼";
const CMD_EMOJIS = ["🐼", "🎀", "🧸", "🌸", "🦋", "🍓", "💖", "🐰", "🍭", "✨"];
const CATEGORY_EMOJI = {
  ai: "🤖", anime: "🎀", "box chat": "💬", config: "⚙️", "contacts admin": "📞",
  custom: "🎀", economy: "💰", fun: "🎉", "fun & social": "🎀", game: "🎮",
  games: "🎮", image: "🖼️", info: "📖", islamic: "🎀", love: "💕", media: "🎬",
  other: "🎀", others: "🎀", owner: "👑", rank: "🏆", software: "🎀", system: "💻",
  tools: "🛠️", tts: "🎀", utility: "🧰", wiki: "🎀"
};

// Mathematical bold font (𝐚𝐛𝐜 𝐀𝐁𝐂 𝟎𝟏𝟐)
function bold(text) {
  return String(text).split("").map(ch => {
    const c = ch.codePointAt(0);
    if (c >= 97 && c <= 122) return String.fromCodePoint(0x1D41A + c - 97);
    if (c >= 65 && c <= 90) return String.fromCodePoint(0x1D400 + c - 65);
    if (c >= 48 && c <= 57) return String.fromCodePoint(0x1D7CE + c - 48);
    return ch;
  }).join("");
}

function getCategoryEmoji(cat) {
  return CATEGORY_EMOJI[cat.toLowerCase()] || "🎀";
}

function categoryBlock(cat, list) {
  let out = `🎀 〔 ${getCategoryEmoji(cat)} ${bold(cat)} 〕 🐼\n`;
  list.sort().forEach((cmd, i) => {
    out += `  ${CMD_EMOJIS[i % CMD_EMOJIS.length]} ${bold(cmd)}\n`;
  });
  out += `${LINE}\n`;
  return out;
}

function footer(total, prefix) {
  return `${BORDER}
🐼 ${bold("Need help with a command?")} 🎀
🎀 ${bold("Use")} ${prefix}${bold("help")} <${bold("command")}> 🐼
${LINE}
🧸 ${bold("Total Commands")}: ${bold(total)} 🎀
⚡ ${bold("Prefix")}: ${prefix} 🐼
👑 ${bold("Creator")}: ${bold(CREATOR)} 💖
${BORDER}`;
}

async function getHelpVideoStream() {
  if (typeof global.utils.getStreamFromURL === "function") {
    return await global.utils.getStreamFromURL(HELP_VIDEO_URL);
  }
  const axios = require("axios");
  const res = await axios.get(HELP_VIDEO_URL, { responseType: "stream" });
  return res.data;
}

// Menu এর সাথে ভিডিও পাঠানো (ভিডিও লোড না হলে শুধু menu যাবে)
async function sendWithVideo(message, body) {
  try {
    const attachment = await getHelpVideoStream();
    return await message.reply({ body, attachment });
  } catch (err) {
    console.error("[help] video load failed:", err.message);
    return message.reply(body);
  }
}

function getDescription(config, langCode) {
  const desc = config.shortDescription || config.description || config.longDescription;

  if (!desc) return "No description available ok";
  if (typeof desc === "string") return desc;

  if (typeof desc === "object") {
    return desc[langCode] || desc.en || Object.values(desc)[0] || "No description available";
  }

  return "No description available";
}

function getGuideText(config, langCode, prefix) {
  let guide = config.guide;

  if (!guide) return "";

  if (typeof guide === "object") {
    guide = guide[langCode] || guide.en || guide.body || Object.values(guide).find(value => typeof value === "string") || "";
    if (typeof guide === "object") guide = guide.body || "";
  }

  if (typeof guide !== "string") return "";

  return guide
    .replace(/\{pn\}/g, prefix + config.name)
    .replace(/\{p\}/g, prefix);
}

module.exports = {
  config: {
    name: "help",
    aliases: ["commands", "cmds", "menu"],
    version: "4.3",
    author: "Xalman",
    countDown: 5,
    role: 0,
    shortDescription: { en: "View command usage" },
    longDescription: { en: "View all available commands" },
    description: "View command usage and command list",
    category: "SYSTEM",
    guide: { en: "{pn}, {pn} [command name], {pn} -c [category]" },
    priority: 1
  },

  langs: {
    en: {
      commandNotFound: "⚠️ 𝐂𝐨𝐦𝐦𝐚𝐧𝐝 \"%1\" 𝐧𝐨𝐭 𝐟𝐨𝐮𝐧𝐝!",
      getInfoCommand: `╭───〔 📌 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐈𝐍𝐅𝐎 〕───╮
│
│ ✨ 𝐍𝐚𝐦𝐞        : %1
│ 📝 𝐃𝐞𝐬𝐜𝐫𝐢𝐩𝐭𝐢𝐨𝐧 : %2
│ 🏷️ 𝐀𝐥𝐢𝐚𝐬𝐞𝐬     : %3
│ 🧬 𝐕𝐞𝐫𝐬𝐢𝐨𝐧     : %4
│ 🛡️ 𝐑𝐨𝐥𝐞        : %5
│ ⏳ 𝐂𝐨𝐨𝐥𝐝𝐨𝐰𝐧    : %6s
│ 👤 𝐀𝐮𝐭𝐡𝐨𝐫      : %7
│
├───〔 📖 𝐔𝐒𝐀𝐆𝐄 〕─────────┤
%8
╰────────────────────────╯`
    }
  },

  onStart: async function ({ api, message, args, event, usersData, threadsData, getLang, role }) {
    const { threadID } = event;
    const langCode = await threadsData.get(threadID, "data.lang") || global.GoatBot.config.language;
    const prefix = getPrefix(threadID);

    // ===== Categories (role অনুযায়ী) =====
    const categories = {};
    let totalCommands = 0;

    for (const [, value] of commands) {
      if (!value?.config) continue;
      if (value.config.role > role) continue;

      const category = (value.config.category || "OTHERS").toUpperCase();

      if (!categories[category]) {
        categories[category] = [];
      }

      categories[category].push(value.config.name);
      totalCommands++;
    }

    // ===== help -c <category> =====
    if (args[0] === "-c" && args[1]) {
      const categoryName = args.slice(1).join(" ").toUpperCase();
      if (!categories[categoryName]) {
        return message.reply(`❌ Category "${categoryName}" not found.`);
      }
      const list = categories[categoryName];
      let msg = `${BORDER}\n   🎀 ${bold("COMMAND MENU")} 🐼\n${BORDER}\n\n`;
      msg += categoryBlock(categoryName, list) + "\n";
      msg += footer(list.length, prefix);
      return sendWithVideo(message, msg);
    }

    // ===== help (full menu) =====
    if (!args[0]) {
      let msg = `${BORDER}\n   🎀 ${bold("COMMAND MENU")} 🐼\n${BORDER}\n\n`;
      for (const category of Object.keys(categories).sort()) {
        msg += categoryBlock(category, categories[category]) + "\n";
      }
      msg += footer(totalCommands, prefix);
      return sendWithVideo(message, msg);
    }

    // ===== help <command> =====
    const commandName = args[0].toLowerCase();
    const command = commands.get(commandName) || commands.get(aliases.get(commandName));

    if (!command) {
      return message.reply(getLang("commandNotFound", args[0]));
    }

    const config = command.config;
    const description = getDescription(config, langCode);
    const usage = getGuideText(config, langCode, prefix);

    const permission =
      config.role == 0 ? "All Users" :
      config.role == 1 ? "Group Admin" :
      config.role == 2 ? "Bot Admin" :
      config.role == 3 ? "Premium User" :
      config.role == 4 ? "Developer" :
      "Unknown";

    const usageText = usage
      .split("\n")
      .map(line => `│   ${line}`)
      .join("\n");

    return message.reply(
      getLang(
        "getInfoCommand",
        config.name,
        description,
        config.aliases?.join(", ") || "None",
        config.version || "1.0.0",
        permission,
        config.countDown || 1,
        config.author || "Unknown",
        usageText
      )
    );
  }
};
