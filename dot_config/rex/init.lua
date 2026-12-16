rex.unbind("cmd+w")

rex.bind("ctrl+b>/", "session.switch")
rex.bind("ctrl+b>b", "client.sidebar.toggle")
rex.bind("ctrl+b>j", "pane.focus", { direction = "down" })
rex.bind("ctrl+b>h", "pane.focus", { direction = "left" })
rex.bind("ctrl+b>l", "pane.focus", { direction = "right" })
rex.bind("ctrl+b>k", "pane.focus", { direction = "up" })
rex.bind("ctrl+b>shift+\\", "pane.split", { direction = "right" })
rex.bind("ctrl+b>-", "pane.split", { direction = "down" })

rex.bind("ctrl+b>r", "client.mode.enter", { name = "resize" })
rex.bind("resize/h", "pane.resize", { direction = "left" })
rex.bind("resize/l", "pane.resize", { direction = "right" })
rex.bind("resize/k", "pane.resize", { direction = "up" })
rex.bind("resize/j", "pane.resize", { direction = "down" })

-- Herdr's prefix+g (lazygit) and prefix+a (gh enhance), each in a new tab.
local rex_cli =
	"/Users/oliver/Library/Application Support/com.superlogical.rex/RexServer/Versions/2275/Rex Server.app/Contents/MacOS/rex"
local rex_sock = "unix:///Users/oliver/Library/Application%20Support/rex/server.sock"
rex.action({
	name = "run_in_tab",
	title = "Run a Command in a New Tab",
	args = { command = "array" },
	run = function(ctx, args)
		local argv = { rex_cli, "-S", rex_sock, "run", "--interactive", "-s", ctx.session_id }
		table.insert(argv, "--")
		for _, a in ipairs(args.command) do
			table.insert(argv, a)
		end
		rex.exec(argv)
	end,
})
rex.bind("ctrl+b>g", "run_in_tab", { command = { "lazygit" } })
rex.bind("ctrl+b>a", "run_in_tab", { command = { "gh", "enhance" } })
rex.bind("ctrl+b>z", "pane.zoom")
