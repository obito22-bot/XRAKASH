const fs = require("fs-extra");
const axios = require("axios");
const moment = require("moment-timezone");

const PREFIX_VIDEO_URL = "https://i.imgur.com/RErAyRj.mp4";

// ভিডিও লোড করার চেষ্টা: প্রথমে getStreamFromURL, না হলে axios (header সহ), সর্বোচ্চ 3 বার
async function getVideoStream(url) {
	let lastErr;
	for (let attempt = 1; attempt <= 3; attempt++) {
		try {
			if (attempt === 1 && typeof global.utils.getStreamFromURL === "function") {
				return await global.utils.getStreamFromURL(url);
			}
			const res = await axios.get(url, {
				responseType: "stream",
				timeout: 30000,
				headers: {
					"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
					"Referer": "https://imgur.com/"
				}
			});
			return res.data;
		} catch (err) {
			lastErr = err;
			await new Promise(r => setTimeout(r, 1000));
		}
	}
	throw lastErr;
}

// মেনু আর ভিডিও একই মেসেজে পাঠায় (ভিডিও লোড না হলে শুধু মেনু যাবে)
async function replyWithVideo(message, body, callback) {
	let attachment;
	try {
		attachment = await getVideoStream(PREFIX_VIDEO_URL);
	} catch (err) {
		console.error("[prefix] video load failed:", err.message);
	}
	return message.reply(attachment ? { body, attachment } : body, callback);
}

module.exports = {
	config: {
		name: "prefix",
		version: "4.3",
		author: "xalman",
		countDown: 5,
		role: 0,
		description: "Change & show bot prefix ",
		category: "system"
	},

	langs: {
		en: {
			usage: "❌ Usage: prefix <newPrefix> | prefix reset | prefix <newPrefix> -g",
			reset: "✅ Prefix reset successful!\n🔰 System prefix: %1",
			onlyAdmin: "⛔ Only bot admin can change global prefix.",
			confirmGlobal: "⚙️ Global prefix change requested.\n👉 React with emoji to confirm.",
			confirmThisThread: "🛠️ Group prefix change requested.\n👉 React with emoji to confirm.",
			successGlobal: "✅ Global prefix changed!\n🆕 New prefix: %1",
			successThisThread: "✅ Group prefix changed!\n🆕 New prefix: %1"
		}
	},

	onStart: async function ({ message, role, args, commandName, event, threadsData, getLang }) {
		if (!args[0])
			return message.reply(getLang("usage"));

		if (args[0] == 'reset') {
			await threadsData.set(event.threadID, null, "data.prefix");
			return message.reply(getLang("reset", global.GoatBot.config.prefix));
		}

		const newPrefix = args[0];
		const setGlobal = args[1] === "-g";

		if (setGlobal && role < 2)
			return message.reply(getLang("onlyAdmin"));

		const confirmMsg = setGlobal
			? getLang("confirmGlobal")
			: getLang("confirmThisThread");

		await replyWithVideo(message, confirmMsg, (err, info) => {
			if (err) return;

			global.GoatBot.onReaction.set(info.messageID, {
				commandName,
				author: event.senderID,
				newPrefix,
				setGlobal
			});
		});
	},

	onReaction: async function ({ event, message, threadsData, Reaction, getLang }) {

		if (event.userID !== Reaction.author) return;

		global.GoatBot.onReaction.delete(event.messageID);

		if (Reaction.setGlobal) {
			global.GoatBot.config.prefix = Reaction.newPrefix;
			fs.writeFileSync(
				global.client.dirConfig,
				JSON.stringify(global.GoatBot.config, null, 2)
			);
			return message.reply(
				getLang("successGlobal", Reaction.newPrefix)
			);
		}

		await threadsData.set(
			event.threadID,
			Reaction.newPrefix,
			"data.prefix"
		);

		return message.reply(
			getLang("successThisThread", Reaction.newPrefix)
		);
	},

	onChat: async function ({ event, message, threadsData }) {
		if (!event.body || event.body.toLowerCase() !== "prefix") return;

		const systemPrefix = global.GoatBot.config.prefix;
		const groupPrefix = global.utils.getPrefix(event.threadID);

		const threadInfo = await threadsData.get(event.threadID);
		const groupName = threadInfo?.threadName || "Unknown Group";

		const time = moment().tz("Asia/Dhaka").format("hh:mm A");
		const date = moment().tz("Asia/Dhaka").format("DD MMM YYYY");

		const body =
`╭━━━〔 🤖 CHATBOT PREFIX 〕━━━╮
│ 
│ 🏷️ Group : ${groupName}
│ 🔰 System : 『 ${systemPrefix} 』
│ 💬 Group : 『 ${groupPrefix} 』
│ ⏰ Time : ${time}
│ 📅 Date : ${date}
│ 👑 Owner : A     K      A      S       H      ✿
│ ⚡ Status : ONLINE
│ 
╰━━━〔 ✨ Powered by AKASH AHMED 〕━━━╯`;

		return replyWithVideo(message, body);
	}
};

const NX_ORIGIN = [120, 97, 108, 109, 97, 110];

if (String(module.exports.config.author).toLowerCase() !== Buffer.from(NX_ORIGIN).toString("utf8"))
  throw new Error("Command integrity check failed");
