import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

function formatTime(iso?: string): string {
	const date = iso ? new Date(iso) : new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function (pi: ExtensionAPI) {
	pi.registerMarkdownTransformer(
		(markdown, { messageType, isStreaming, timestamp }) => {
			if (isStreaming) return markdown;
			if (messageType !== "user" && messageType !== "assistant") return markdown;
			if (!markdown) return markdown;

			const time = formatTime(timestamp);
			return `\`${time}\`\n\n${markdown}`;
		},
		{ messageTypes: ["user", "assistant"] },
	);
}
